"use server";

import { revalidatePath } from "next/cache";
import QRCode from "qrcode";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { BASE_ASSESSMENTS, QUESTION_KEYS } from "@/lib/assessments";
import {
  type AssessmentMode,
  type IntegrityEvent,
  type IntegrityMetrics,
  type IntegrityReviewStatus,
  type AttemptProctoringData,
  type CooldownRecord,
  evaluateAttemptIntegrity,
  PROCTORING_CONFIG,
} from "@/lib/proctoring";

/**
 * Get catalog of available skill assessments with genuine user certificate status
 */
export async function getAvailableAssessments() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return BASE_ASSESSMENTS.map((test) => ({
      ...test,
      status: "Available",
      lastScore: null,
      certId: null,
      hasActiveAttempt: false,
      activeAttemptId: null as string | null,
    }));
  }

  // Fetch genuine certificates for this user
  const { data: certs = [] } = await adminClient
    .from("certificates")
    .select("certificate_id, skill_name, score, created_at, status")
    .eq("user_id", user.id)
    .eq("status", "active");

  const certMap = new Map<string, any>();
  (certs || []).forEach((c: any) => {
    certMap.set(c.skill_name?.toLowerCase(), c);
  });

  // Fetch active in-progress attempts for this user
  const { data: activeAttempts = [] } = await adminClient
    .from("assessment_attempts")
    .select("id, assessment_id, expires_at, status")
    .eq("user_id", user.id)
    .eq("status", "in_progress");

  const activeAttemptMap = new Map<string, any>();
  (activeAttempts || []).forEach((att: any) => {
    if (new Date(att.expires_at).getTime() > Date.now()) {
      activeAttemptMap.set(att.assessment_id, att);
    }
  });

  // Fetch assessment rows to map by skill_id
  const { data: dbAssessments = [] } = await adminClient
    .from("assessments")
    .select("id, skill_id, total_questions, duration_minutes, passing_score");

  const dbAssessMap = new Map<string, any>();
  (dbAssessments || []).forEach((a: any) => {
    dbAssessMap.set(a.skill_id, a);
    dbAssessMap.set(a.id, a);
  });

  return BASE_ASSESSMENTS.map((test) => {
    const matchingCert =
      certMap.get(test.skillName.toLowerCase()) ||
      certMap.get(test.title.toLowerCase()) ||
      (certs || []).find(
        (c: any) =>
          c.skill_name?.toLowerCase().includes(test.skillSlug) ||
          test.skillName.toLowerCase().includes(c.skill_name?.toLowerCase() || "")
      );

    const dbA = (dbAssessments || []).find(
      (a: any) => a.title?.toLowerCase() === test.title?.toLowerCase()
    );

    const activeAtt = dbA ? activeAttemptMap.get(dbA.id) : null;

    if (matchingCert) {
      return {
        ...test,
        status: "Completed",
        lastScore: matchingCert.score,
        certId: matchingCert.certificate_id,
        hasActiveAttempt: false,
        activeAttemptId: null as string | null,
      };
    }

    return {
      ...test,
      status: activeAtt ? "In Progress" : "Available",
      lastScore: null,
      certId: null,
      hasActiveAttempt: !!activeAtt,
      activeAttemptId: activeAtt?.id || null,
    };
  });
}

/**
 * Check candidate eligibility and 7-day cooldown status for an assessment
 */
export async function checkAssessmentEligibility(assessmentSlug: string, mode: AssessmentMode = "certificate") {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      isEligible: false,
      error: "Authentication required.",
      inCooldown: false,
      nextEligibleAt: null,
      formattedNextEligibleAt: null,
    };
  }

  const meta =
    BASE_ASSESSMENTS.find((a) => a.id === assessmentSlug || a.skillSlug === assessmentSlug) ||
    BASE_ASSESSMENTS[0];

  // Resolve assessment ID
  let assessmentId: string | null = null;
  const { data: dbA } = await adminClient
    .from("assessments")
    .select("id, title, duration_minutes, total_questions, passing_score")
    .ilike("title", `%${meta.title.split(" ")[0]}%`)
    .maybeSingle();

  assessmentId = dbA?.id || null;

  if (!assessmentId) {
    return { isEligible: true, inCooldown: false };
  }

  // 1. Check for active in-progress attempt that can be resumed
  const { data: inProgress } = await adminClient
    .from("assessment_attempts")
    .select("id, expires_at, started_at, status")
    .eq("user_id", user.id)
    .eq("assessment_id", assessmentId)
    .eq("status", "in_progress")
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (inProgress) {
    const expiryMs = new Date(inProgress.expires_at).getTime();
    if (Date.now() < expiryMs) {
      // Valid active attempt that can be resumed
      return {
        isEligible: true,
        hasActiveAttempt: true,
        activeAttemptId: inProgress.id,
        remainingSeconds: Math.floor((expiryMs - Date.now()) / 1000),
      };
    } else {
      // Expired in-progress attempt - finalize it automatically
      await autoFinalizeExpiredAttempt(inProgress.id, adminClient);
    }
  }

  // 2. If mode is practice, practice assessments are NEVER blocked by cooldown
  if (mode === "practice") {
    return { isEligible: true, inCooldown: false };
  }

  // 3. For Verified Certificate Assessment: check 7-Day Retake Restriction
  // Check platform_settings for direct cooldown
  const cdKey = `cooldown:${user.id}:${assessmentId}`;
  const generalCdKey = `cooldown:${user.id}`;

  const { data: cdSettings } = await adminClient
    .from("platform_settings")
    .select("value_json")
    .in("key", [cdKey, generalCdKey]);

  for (const s of cdSettings || []) {
    if (s?.value_json && s.value_json.status === "active") {
      const cdData = s.value_json as CooldownRecord;
      const cdUntil = new Date(cdData.cooldownUntil).getTime();
      if (Date.now() < cdUntil) {
        const nextEligibleDate = new Date(cdUntil);
        return {
          isEligible: false,
          inCooldown: true,
          reason: cdData.reason || "7-day retake cooldown in effect.",
          nextEligibleAt: nextEligibleDate.toISOString(),
          formattedNextEligibleAt: nextEligibleDate.toLocaleString("en-US", {
            dateStyle: "medium",
            timeStyle: "short",
          }),
          attemptId: cdData.attemptId,
          appealStatus: cdData.appeal?.status || "NONE",
        };
      }
    }
  }

  // Also query recent assessment_attempts started within the last 7 days
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data: recentAttempts = [] } = await adminClient
    .from("assessment_attempts")
    .select("id, started_at, user_agent, status")
    .eq("user_id", user.id)
    .eq("assessment_id", assessmentId)
    .gte("started_at", sevenDaysAgo)
    .order("started_at", { ascending: false });

  for (const att of recentAttempts || []) {
    let isCertMode = false;
    try {
      if (att.user_agent && att.user_agent.startsWith("{")) {
        const parsed = JSON.parse(att.user_agent);
        isCertMode = parsed.mode === "certificate";
      }
    } catch {
      isCertMode = false;
    }

    if (isCertMode) {
      const startedMs = new Date(att.started_at).getTime();
      const nextEligibleDate = new Date(startedMs + 7 * 24 * 60 * 60 * 1000);
      if (Date.now() < nextEligibleDate.getTime()) {
        return {
          isEligible: false,
          inCooldown: true,
          reason: "Seven-Day Retake Restriction: Once a verified assessment attempt starts, another attempt cannot be launched for 7 days.",
          nextEligibleAt: nextEligibleDate.toISOString(),
          formattedNextEligibleAt: nextEligibleDate.toLocaleString("en-US", {
            dateStyle: "medium",
            timeStyle: "short",
          }),
          attemptId: att.id,
        };
      }
    }
  }

  return { isEligible: true, inCooldown: false };
}

/**
 * Start a brand-new assessment attempt or resume an active one
 * Returns { success, attemptId, isResumed, error, nextEligibleAt }
 */
export async function startOrResumeAssessment(assessmentSlug: string, mode: AssessmentMode = "practice") {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to start assessment." };
  }

  const meta =
    BASE_ASSESSMENTS.find((a) => a.id === assessmentSlug || a.skillSlug === assessmentSlug) ||
    BASE_ASSESSMENTS[0];

  // Resolve assessment entity
  const { data: dbAssessment } = await adminClient
    .from("assessments")
    .select("id, title, duration_minutes, total_questions, passing_score, skill_id")
    .ilike("title", `%${meta.title.split(" ")[0]}%`)
    .maybeSingle();

  if (!dbAssessment?.id) {
    return { error: "Assessment record not found in system." };
  }

  // 1. Check if user already has an active in_progress attempt for this assessment
  const { data: existingActive } = await adminClient
    .from("assessment_attempts")
    .select("id, expires_at, started_at, status, user_agent")
    .eq("user_id", user.id)
    .eq("assessment_id", dbAssessment.id)
    .eq("status", "in_progress")
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existingActive) {
    const expiryMs = new Date(existingActive.expires_at).getTime();
    if (Date.now() < expiryMs) {
      // Resume existing attempt
      return {
        success: true,
        attemptId: existingActive.id,
        isResumed: true,
      };
    } else {
      // Expired - auto-finalize
      await autoFinalizeExpiredAttempt(existingActive.id, adminClient);
    }
  }

  // 2. Check 7-day cooldown if Certificate Mode
  if (mode === "certificate") {
    const eligibility = await checkAssessmentEligibility(assessmentSlug, "certificate");
    if (!eligibility.isEligible && eligibility.inCooldown) {
      return {
        error: eligibility.reason || "Seven-Day Retake Restriction in effect.",
        nextEligibleAt: eligibility.nextEligibleAt,
        formattedNextEligibleAt: eligibility.formattedNextEligibleAt,
      };
    }
  }

  // 3. Sample 30 validated questions from database pool of 500
  const { data: questionPool = [] } = await adminClient
    .from("assessment_questions")
    .select("id")
    .eq("assessment_id", dbAssessment.id);

  if (!questionPool || questionPool.length < 30) {
    return { error: "Insufficient questions in database pool to launch assessment." };
  }

  const shuffledIds = [...questionPool]
    .sort(() => 0.5 - Math.random())
    .slice(0, 30)
    .map((q: any) => q.id);

  const durationMinutes = dbAssessment.duration_minutes || meta.durationMinutes || 35;
  const startedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000).toISOString();
  const cooldownUntil = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  const proctoringMetadata = {
    mode,
    questionIds: shuffledIds,
    currentQuestionIndex: 0,
    isProctored: mode === "certificate",
    consentGivenAt: mode === "certificate" ? startedAt : undefined,
    cooldownUntil: mode === "certificate" ? cooldownUntil : undefined,
    events: [],
    metrics: {
      fullscreenExits: 0,
      focusLostCount: 0,
      totalDurationAwaySeconds: 0,
      clipboardAttempts: 0,
      screenshotSignals: 0,
    },
  };

  // Insert brand new attempt into assessment_attempts
  const { data: newAttempt, error: createErr } = await adminClient
    .from("assessment_attempts")
    .insert({
      assessment_id: dbAssessment.id,
      user_id: user.id,
      status: "in_progress",
      started_at: startedAt,
      expires_at: expiresAt,
      user_agent: JSON.stringify(proctoringMetadata),
    })
    .select("id")
    .single();

  if (createErr || !newAttempt) {
    console.error("Failed to create assessment attempt:", createErr);
    return { error: createErr?.message || "Failed to initialize exam session." };
  }

  // If certificate mode, record cooldown in platform_settings immediately upon starting
  if (mode === "certificate") {
    const cdRecord: CooldownRecord = {
      userId: user.id,
      candidateName: user.user_metadata?.full_name || user.email?.split("@")[0] || "Candidate",
      attemptId: newAttempt.id,
      assessmentSlug,
      reason: "7-day retake restriction active from exam start.",
      cooldownStartedAt: startedAt,
      cooldownUntil,
      status: "active",
      appeal: {
        status: "NONE",
        submittedAt: "",
        reason: "",
      },
    };

    await adminClient.from("platform_settings").upsert(
      {
        key: `cooldown:${user.id}:${dbAssessment.id}`,
        value: "active",
        value_json: cdRecord,
      },
      { onConflict: "key" }
    );
  }

  revalidatePath("/dashboard/freelancer/assessments");
  revalidatePath(`/dashboard/freelancer/assessments/${assessmentSlug}`);

  return {
    success: true,
    attemptId: newAttempt.id,
    isResumed: false,
  };
}

/**
 * Fetch authoritative exam session data for the dedicated exam interface (/exam/[attemptId])
 */
export async function getExamSession(attemptId: string) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to access exam session." };
  }

  const { data: attempt, error: attErr } = await adminClient
    .from("assessment_attempts")
    .select(`
      id,
      assessment_id,
      user_id,
      status,
      started_at,
      expires_at,
      submitted_at,
      score,
      percentage,
      passed,
      user_agent,
      assessment:assessments(id, title, duration_minutes, total_questions, passing_score)
    `)
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .single();

  if (attErr || !attempt) {
    return { error: "Exam attempt not found or unauthorized access." };
  }

  // If attempt was already finalized (submitted or expired), return finalized status
  if (attempt.status !== "in_progress") {
    return {
      isFinalized: true,
      attempt: {
        id: attempt.id,
        assessmentTitle: attempt.assessment?.title || "Skill Evaluation",
        status: attempt.status,
        score: attempt.score,
        percentage: attempt.percentage,
        passed: attempt.passed,
        submittedAt: attempt.submitted_at,
      },
    };
  }

  // Check server-authoritative timer
  const nowMs = Date.now();
  const expiryMs = new Date(attempt.expires_at).getTime();

  if (nowMs >= expiryMs) {
    // Automatically finalize expired attempt
    const finalized = await autoFinalizeExpiredAttempt(attempt.id, adminClient);
    return {
      isFinalized: true,
      expired: true,
      attempt: finalized,
    };
  }

  const remainingSeconds = Math.max(0, Math.floor((expiryMs - nowMs) / 1000));

  // Extract question IDs and mode from metadata
  let metadata: any = {};
  try {
    metadata = JSON.parse(attempt.user_agent || "{}");
  } catch {
    metadata = {};
  }

  const questionIds: string[] = metadata.questionIds || [];
  const mode: AssessmentMode = metadata.mode || "practice";

  if (!questionIds || questionIds.length === 0) {
    return { error: "Corrupted exam session: missing question sequence." };
  }

  // Query the exact 30 questions from assessment_questions table
  const { data: dbQuestions = [] } = await adminClient
    .from("assessment_questions")
    .select("id, question_text, options, points, difficulty")
    .in("id", questionIds);

  // Preserve consistent sampled ordering
  const questionMap = new Map<string, any>();
  (dbQuestions || []).forEach((q: any) => questionMap.set(q.id, q));

  const orderedQuestions = questionIds
    .map((qId, idx) => {
      const q = questionMap.get(qId);
      if (!q) return null;
      return {
        id: q.id,
        index: idx + 1,
        question: q.question_text,
        options: Array.isArray(q.options) ? q.options : [],
        points: q.points || 1,
        difficulty: q.difficulty || "medium",
      };
    })
    .filter((item: any) => Boolean(item));

  // Query already saved answers for this attempt
  const { data: savedAnswerRows = [] } = await adminClient
    .from("assessment_answers")
    .select("question_id, selected_answer")
    .eq("attempt_id", attempt.id);

  const savedAnswers: Record<string, string> = {};
  (savedAnswerRows || []).forEach((row: any) => {
    savedAnswers[row.question_id] = row.selected_answer;
  });

  const currentQuestionIndex =
    typeof metadata.currentQuestionIndex === "number" && metadata.currentQuestionIndex >= 0
      ? metadata.currentQuestionIndex
      : 0;

  return {
    error: null,
    isFinalized: false,
    session: {
      attemptId: attempt.id,
      assessmentId: attempt.assessment_id,
      assessmentTitle: attempt.assessment?.title || "Skill Evaluation",
      durationMinutes: attempt.assessment?.duration_minutes || 35,
      passingScore: attempt.assessment?.passing_score || 70,
      totalQuestions: orderedQuestions.length,
      mode,
      remainingSeconds,
      expiresAt: attempt.expires_at,
      startedAt: attempt.started_at,
      questions: orderedQuestions,
      savedAnswers,
      currentQuestionIndex,
    },
  };
}

/**
 * Persist candidate's current question index server-side.
 * Called whenever candidate navigates between questions so refresh or reconnect
 * restores the exact question without restarting the exam or losing any state.
 */
export async function updateExamCurrentIndex(attemptId: string, questionIndex: number) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required." };
  }

  // Fetch attempt to check status and authorization
  const { data: attempt, error: attErr } = await adminClient
    .from("assessment_attempts")
    .select("id, status, user_agent, user_id, expires_at")
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .single();

  if (attErr || !attempt) {
    return { error: "Attempt not found or unauthorized access." };
  }

  if (attempt.status !== "in_progress") {
    return { error: "Exam is no longer active." };
  }

  if (Date.now() >= new Date(attempt.expires_at).getTime()) {
    return { error: "Exam time has expired." };
  }

  let metadata: any = {};
  try {
    metadata = JSON.parse(attempt.user_agent || "{}");
  } catch {
    metadata = {};
  }

  const safeIdx = Math.max(0, Math.floor(questionIndex));
  metadata.currentQuestionIndex = safeIdx;

  const { error: updateErr } = await adminClient
    .from("assessment_attempts")
    .update({
      user_agent: JSON.stringify(metadata),
    })
    .eq("id", attempt.id);

  if (updateErr) {
    return { error: updateErr.message };
  }

  return { success: true, currentQuestionIndex: safeIdx };
}

/**
 * Save candidate answer in real-time to the database
 */
export async function saveAssessmentAnswer(attemptId: string, questionId: string, selectedAnswer: string) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to save answers." };
  }

  // Verify attempt is active and not expired
  const { data: attempt } = await adminClient
    .from("assessment_attempts")
    .select("id, user_id, status, expires_at")
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .single();

  if (!attempt || attempt.status !== "in_progress") {
    return { error: "Attempt is no longer active." };
  }

  if (Date.now() >= new Date(attempt.expires_at).getTime()) {
    await autoFinalizeExpiredAttempt(attempt.id, adminClient);
    return { error: "Exam time has expired." };
  }

  // Check if answer already exists
  const { data: existing } = await adminClient
    .from("assessment_answers")
    .select("id")
    .eq("attempt_id", attemptId)
    .eq("question_id", questionId)
    .maybeSingle();

  if (existing?.id) {
    await adminClient
      .from("assessment_answers")
      .update({
        selected_answer: selectedAnswer,
        answered_at: new Date().toISOString(),
      })
      .eq("id", existing.id);
  } else {
    await adminClient.from("assessment_answers").insert({
      attempt_id: attemptId,
      question_id: questionId,
      selected_answer: selectedAnswer,
      is_correct: false,
      points_earned: 0,
      answered_at: new Date().toISOString(),
    });
  }

  return { success: true, savedAt: new Date().toISOString() };
}

/**
 * Helper to automatically finalize an expired assessment attempt using whatever answers were saved
 */
async function autoFinalizeExpiredAttempt(attemptId: string, adminClient: any) {
  const { data: attempt } = await adminClient
    .from("assessment_attempts")
    .select(`
      id,
      user_id,
      assessment_id,
      started_at,
      expires_at,
      user_agent,
      assessment:assessments(id, title, passing_score, skill_id)
    `)
    .eq("id", attemptId)
    .single();

  if (!attempt) return null;

  let metadata: any = {};
  try {
    metadata = JSON.parse(attempt.user_agent || "{}");
  } catch {
    metadata = {};
  }

  const questionIds: string[] = metadata.questionIds || [];
  const { data: dbQuestions = [] } = await adminClient
    .from("assessment_questions")
    .select("id, correct_answer")
    .in("id", questionIds);

  const answerMap = new Map<string, string>();
  dbQuestions.forEach((q: any) => answerMap.set(q.id, q.correct_answer));

  // Query saved answers
  const { data: savedAnswers = [] } = await adminClient
    .from("assessment_answers")
    .select("id, question_id, selected_answer")
    .eq("attempt_id", attempt.id);

  let correctCount = 0;
  for (const ans of savedAnswers || []) {
    const isCorrect = ans.selected_answer === answerMap.get(ans.question_id);
    if (isCorrect) correctCount++;
    await adminClient
      .from("assessment_answers")
      .update({ is_correct: isCorrect, points_earned: isCorrect ? 1 : 0 })
      .eq("id", ans.id);
  }

  const totalQ = Math.max(30, questionIds.length);
  const scorePct = Math.round((correctCount / totalQ) * 100);
  const passed = scorePct >= (attempt.assessment?.passing_score || 70);

  metadata.expired = true;
  metadata.autoFinalizedAt = new Date().toISOString();

  await adminClient
    .from("assessment_attempts")
    .update({
      status: "completed",
      score: scorePct,
      percentage: scorePct,
      passed,
      submitted_at: attempt.expires_at,
      user_agent: JSON.stringify(metadata),
    })
    .eq("id", attempt.id);

  return {
    id: attempt.id,
    assessmentTitle: attempt.assessment?.title || "Skill Evaluation",
    status: "completed",
    score: scorePct,
    percentage: scorePct,
    passed,
    submittedAt: attempt.expires_at,
  };
}

/**
 * Finalize an active exam attempt upon candidate submission
 */
export async function finalizeExamAttempt(
  attemptId: string,
  options?: {
    proctoringData?: {
      events: IntegrityEvent[];
      metrics: IntegrityMetrics;
    };
  }
) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to submit assessment." };
  }

  const { data: attempt, error: attErr } = await adminClient
    .from("assessment_attempts")
    .select(`
      id,
      user_id,
      assessment_id,
      status,
      started_at,
      expires_at,
      user_agent,
      assessment:assessments(id, title, duration_minutes, total_questions, passing_score, skill_id)
    `)
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .single();

  if (attErr || !attempt) {
    return { error: "Exam attempt not found." };
  }

  if (attempt.status !== "in_progress") {
    return {
      success: true,
      alreadyFinalized: true,
      score: attempt.score,
      passed: attempt.passed,
    };
  }

  let metadata: any = {};
  try {
    metadata = JSON.parse(attempt.user_agent || "{}");
  } catch {
    metadata = {};
  }

  const questionIds: string[] = metadata.questionIds || [];
  const mode: AssessmentMode = metadata.mode || "practice";

  // Query correct answers from assessment_questions
  const { data: dbQuestions = [] } = await adminClient
    .from("assessment_questions")
    .select("id, correct_answer")
    .in("id", questionIds);

  const answerMap = new Map<string, string>();
  dbQuestions.forEach((q: any) => answerMap.set(q.id, q.correct_answer));

  // Query all candidate answers saved in assessment_answers
  const { data: savedAnswers = [] } = await adminClient
    .from("assessment_answers")
    .select("id, question_id, selected_answer")
    .eq("attempt_id", attempt.id);

  let correctCount = 0;
  for (const ans of savedAnswers || []) {
    const isCorrect = ans.selected_answer === answerMap.get(ans.question_id);
    if (isCorrect) correctCount++;
    await adminClient
      .from("assessment_answers")
      .update({ is_correct: isCorrect, points_earned: isCorrect ? 1 : 0 })
      .eq("id", ans.id);
  }

  const totalQuestions = Math.max(30, questionIds.length);
  const scorePct = Math.round((correctCount / totalQuestions) * 100);
  const passed = scorePct >= (attempt.assessment?.passing_score || 70);

  // Evaluate proctoring if certificate mode
  let integrityEvaluation: {
    status: IntegrityReviewStatus;
    summary: string;
    violations: string[];
  } = {
    status: "CLEARED",
    summary: "Standard practice assessment — proctoring disabled.",
    violations: [],
  };

  if (mode === "certificate") {
    const events = options?.proctoringData?.events || metadata.events || [];
    const metrics = options?.proctoringData?.metrics || metadata.metrics || {
      fullscreenExits: 0,
      focusLostCount: 0,
      totalDurationAwaySeconds: 0,
      clipboardAttempts: 0,
      screenshotSignals: 0,
    };
    integrityEvaluation = evaluateAttemptIntegrity(events, metrics);
  }

  // Get candidate full name
  const { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("id, full_name")
    .eq("user_id", user.id)
    .maybeSingle();

  const candidateName =
    flProfile?.full_name ||
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "Verified Professional";

  let certificateId: string | null = null;

  // Issue Certificate ONLY IF: Certificate mode + passed + integrity CLEARED
  if (mode === "certificate" && passed && integrityEvaluation.status === "CLEARED") {
    certificateId = `CERT-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

    const achievementLevel =
      scorePct >= 95
        ? "Top 2% Globally (Expert Distinction)"
        : scorePct >= 85
        ? "Top 5% Globally (Advanced Professional)"
        : "Verified Professional";

    await adminClient.from("certificates").insert({
      certificate_id: certificateId,
      user_id: user.id,
      attempt_id: attempt.id,
      skill_id: attempt.assessment?.skill_id,
      skill_name: attempt.assessment?.title,
      candidate_name: candidateName,
      score: scorePct,
      percentage: scorePct,
      achievement_level: achievementLevel,
      status: "active",
      verification_url: `/verify/certificate/${certificateId}`,
    });

    if (flProfile?.id && attempt.assessment?.skill_id) {
      await adminClient.from("freelancer_skills").upsert(
        {
          freelancer_id: flProfile.id,
          skill_id: attempt.assessment.skill_id,
          is_verified: true,
          years_experience: 3,
        },
        { onConflict: "freelancer_id,skill_id" }
      );
    }
  }

  // Update attempt user_agent metadata
  metadata.integrityStatus = integrityEvaluation.status;
  metadata.integritySummary = integrityEvaluation.summary;
  metadata.violations = integrityEvaluation.violations;
  metadata.certificateId = certificateId;
  metadata.submittedAt = new Date().toISOString();
  if (options?.proctoringData) {
    metadata.events = options.proctoringData.events;
    metadata.metrics = options.proctoringData.metrics;
  }

  const finalStatus =
    mode === "practice"
      ? "completed"
      : integrityEvaluation.status === "VIOLATION_CONFIRMED"
      ? "integrity_violation"
      : integrityEvaluation.status === "FLAGGED_FOR_REVIEW"
      ? "pending_review"
      : "completed";

  await adminClient
    .from("assessment_attempts")
    .update({
      status: finalStatus,
      score: scorePct,
      percentage: scorePct,
      passed: mode === "certificate" && integrityEvaluation.status === "VIOLATION_CONFIRMED" ? false : passed,
      submitted_at: new Date().toISOString(),
      user_agent: JSON.stringify(metadata),
    })
    .eq("id", attempt.id);

  revalidatePath("/dashboard/freelancer");
  revalidatePath("/dashboard/freelancer/assessments");
  revalidatePath("/dashboard/freelancer/profile");
  revalidatePath("/admin/integrity");

  return {
    success: true,
    score: scorePct,
    passed: mode === "certificate" && integrityEvaluation.status === "VIOLATION_CONFIRMED" ? false : passed,
    certificateId,
    mode,
    integrityStatus: integrityEvaluation.status,
    integritySummary: integrityEvaluation.summary,
    violations: integrityEvaluation.violations,
    answeredCount: savedAnswers.length,
    totalQuestions,
  };
}

/**
 * Fetch genuine active assessment questions from the database pool (Samples exactly 30 from the 500 validated questions)
 */
export async function getAssessmentActiveQuestions(assessmentSlug: string) {
  const adminClient = (await createAdminClient()) as any;
  const meta =
    BASE_ASSESSMENTS.find((a) => a.id === assessmentSlug || a.skillSlug === assessmentSlug) ||
    BASE_ASSESSMENTS[0];

  const { data: dbA } = await adminClient
    .from("assessments")
    .select("id, title, total_questions, duration_minutes, passing_score")
    .ilike("title", `%${meta.title.split(" ")[0]}%`)
    .maybeSingle();

  if (!dbA?.id) {
    return { error: "Assessment not found in database.", questions: [], totalCount: 0 };
  }

  const { data: allQuestions = [], error } = await adminClient
    .from("assessment_questions")
    .select("id, question_text, options, points, difficulty, explanation")
    .eq("assessment_id", dbA.id);

  if (error || !allQuestions || allQuestions.length === 0) {
    return { error: "No validated questions found for this assessment.", questions: [], totalCount: 0 };
  }

  const shuffled = [...allQuestions].sort(() => 0.5 - Math.random());
  const selected = shuffled.slice(0, 30);

  const formatted = selected.map((q: any, idx: number) => ({
    id: q.id,
    index: idx + 1,
    question: q.question_text,
    options: Array.isArray(q.options) ? q.options : [],
    points: q.points || 1,
    difficulty: q.difficulty || "medium",
  }));

  return {
    error: null,
    assessmentId: dbA.id,
    title: dbA.title,
    durationMinutes: dbA.duration_minutes || 35,
    passingScore: dbA.passing_score || 70,
    totalCount: formatted.length,
    questions: formatted,
  };
}

/**
 * Fetch Question Bank inventory counts backed by actual database rows in Supabase
 */
export async function getQuestionBankInventory() {
  const adminClient = (await createAdminClient()) as any;
  const { data: dbAssessments = [] } = await adminClient
    .from("assessments")
    .select("id, title, duration_minutes, total_questions, passing_score, skill_id, skills(slug, name)");

  const inventory = [];
  let totalQuestionsInBank = 0;

  for (const a of dbAssessments || []) {
    const { count = 0 } = await adminClient
      .from("assessment_questions")
      .select("*", { count: "exact", head: true })
      .eq("assessment_id", a.id);

    inventory.push({
      id: a.id,
      title: a.title,
      skillSlug: a.skills?.slug || "general",
      skillName: a.skills?.name || a.title,
      durationMinutes: a.duration_minutes,
      examQuestionCount: a.total_questions || 30,
      passingScore: a.passing_score,
      bankQuestionCount: count || 0,
      status: (count || 0) >= 500 ? "FULLY_PROVISIONED" : "PARTIAL",
    });
    totalQuestionsInBank += (count || 0);
  }

  return { inventory, totalQuestionsInBank };
}

/**
 * Check if the candidate currently has an active 7-day cooldown on verified certificate assessments
 */
export async function getAssessmentCooldownStatus() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { inCooldown: false, cooldownUntil: null, reason: null, appealStatus: null };
  }

  const cooldownKey = `cooldown:${user.id}`;
  const { data: record } = await adminClient
    .from("platform_settings")
    .select("value_json")
    .eq("key", cooldownKey)
    .maybeSingle();

  if (!record?.value_json || record.value_json.status === "lifted") {
    return { inCooldown: false, cooldownUntil: null, reason: null, appealStatus: null };
  }

  const cooldownData = record.value_json as CooldownRecord;
  const cooldownUntil = new Date(cooldownData.cooldownUntil).getTime();

  if (Date.now() >= cooldownUntil) {
    return { inCooldown: false, cooldownUntil: null, reason: null, appealStatus: null };
  }

  return {
    inCooldown: true,
    cooldownUntil: cooldownData.cooldownUntil,
    reason: cooldownData.reason,
    attemptId: cooldownData.attemptId,
    appealStatus: cooldownData.appeal?.status || "NONE",
  };
}

/**
 * Record explicit candidate consent prior to launching a proctored certificate assessment
 */
export async function recordProctoringConsent(assessmentSlug: string) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to record consent." };
  }

  try {
    await adminClient.from("user_consents").insert({
      user_id: user.id,
      consent_type: `proctored_assessment_agreement:${assessmentSlug}`,
      version: "v1.0",
      consented_at: new Date().toISOString(),
    });
    return { success: true };
  } catch (err: any) {
    return { success: true };
  }
}

/**
 * Submit Candidate Assessment Attempt (Backward-compatible fallback)
 */
export async function submitAssessmentAttempt(
  assessmentSlug: string,
  answers: Record<string | number, string>,
  timeTakenSeconds: number,
  options?: {
    mode?: AssessmentMode;
    proctoringData?: {
      events: IntegrityEvent[];
      metrics: IntegrityMetrics;
      consentGivenAt?: string;
    };
  }
) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to submit assessment.", data: null };
  }

  const mode: AssessmentMode = options?.mode || "practice";
  const meta = BASE_ASSESSMENTS.find((a) => a.id === assessmentSlug || a.skillSlug === assessmentSlug) || BASE_ASSESSMENTS[0];

  const { data: dbA } = await adminClient
    .from("assessments")
    .select("id, title, duration_minutes, total_questions, passing_score, skill_id")
    .ilike("title", `%${meta.title.split(" ")[0]}%`)
    .maybeSingle();

  if (!dbA?.id) {
    return { error: "Assessment record not found in system.", data: null };
  }

  // Score evaluation against actual questions in database
  const answerKeys = Object.keys(answers);
  const isUuidKey = answerKeys.length > 0 && String(answerKeys[0]).length > 20;

  let correctCount = 0;
  let totalQuestions = 30;
  let answerEntries: any[] = [];

  if (isUuidKey) {
    const { data: dbQuestions = [] } = await adminClient
      .from("assessment_questions")
      .select("id, correct_answer")
      .in("id", answerKeys);

    totalQuestions = Math.max(dbQuestions.length, 30);
    for (const q of dbQuestions) {
      const selected = answers[q.id];
      const isCorrect = selected === q.correct_answer;
      if (isCorrect) correctCount++;
      answerEntries.push({
        question_id: q.id,
        selected_answer: String(selected || ""),
        is_correct: isCorrect,
        points_earned: isCorrect ? 1 : 0,
        answered_at: new Date().toISOString(),
      });
    }
  } else {
    const fallbackKey = QUESTION_KEYS[meta.id] || QUESTION_KEYS["nextjs-enterprise"] || {};
    totalQuestions = 30;
    for (const [qIdStr, selectedAnswer] of Object.entries(answers)) {
      const qId = Number(qIdStr);
      const isCorrect = selectedAnswer === fallbackKey[qId];
      if (isCorrect) correctCount++;
    }
  }

  const scorePct = Math.round((correctCount / totalQuestions) * 100);
  const passed = scorePct >= meta.passingScore;

  const { data: flProfile } = await adminClient
    .from("freelancer_profiles")
    .select("id, full_name")
    .eq("user_id", user.id)
    .maybeSingle();

  const candidateName =
    flProfile?.full_name ||
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "Verified Professional";

  let integrityEvaluation: {
    status: IntegrityReviewStatus;
    summary: string;
    violations: string[];
  } = {
    status: "CLEARED",
    summary: "Standard practice assessment — proctoring disabled.",
    violations: [],
  };

  if (mode === "certificate") {
    const events = options?.proctoringData?.events || [];
    const metrics = options?.proctoringData?.metrics || {
      fullscreenExits: 0,
      focusLostCount: 0,
      totalDurationAwaySeconds: 0,
      clipboardAttempts: 0,
      screenshotSignals: 0,
    };
    integrityEvaluation = evaluateAttemptIntegrity(events, metrics);
  }

  const proctoringMetadata = {
    mode,
    isProctored: mode === "certificate",
    consentGivenAt: options?.proctoringData?.consentGivenAt || (mode === "certificate" ? new Date().toISOString() : undefined),
    integrityStatus: integrityEvaluation.status,
    events: options?.proctoringData?.events || [],
    metrics: options?.proctoringData?.metrics || {
      fullscreenExits: 0,
      focusLostCount: 0,
      totalDurationAwaySeconds: 0,
      clipboardAttempts: 0,
      screenshotSignals: 0,
    },
  };

  const attemptStatus =
    mode === "practice"
      ? "completed"
      : integrityEvaluation.status === "VIOLATION_CONFIRMED"
      ? "integrity_violation"
      : integrityEvaluation.status === "FLAGGED_FOR_REVIEW"
      ? "pending_review"
      : "completed";

  const { data: attempt, error: attemptErr } = await adminClient
    .from("assessment_attempts")
    .insert({
      assessment_id: dbA.id,
      user_id: user.id,
      started_at: new Date(Date.now() - (timeTakenSeconds || 60) * 1000).toISOString(),
      submitted_at: new Date().toISOString(),
      status: attemptStatus,
      score: scorePct,
      percentage: scorePct,
      passed: mode === "certificate" && integrityEvaluation.status === "VIOLATION_CONFIRMED" ? false : passed,
      time_taken_seconds: timeTakenSeconds || 60,
      user_agent: JSON.stringify(proctoringMetadata),
    })
    .select()
    .single();

  if (attemptErr) {
    return { error: attemptErr.message, data: null };
  }

  let certificateId: string | null = null;
  if (mode === "certificate" && passed && integrityEvaluation.status === "CLEARED") {
    certificateId = `CERT-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    await adminClient.from("certificates").insert({
      certificate_id: certificateId,
      user_id: user.id,
      attempt_id: attempt.id,
      skill_id: dbA.skill_id,
      skill_name: meta.skillName,
      candidate_name: candidateName,
      score: scorePct,
      percentage: scorePct,
      achievement_level: "Verified Professional",
      status: "active",
      verification_url: `/verify/certificate/${certificateId}`,
    });
  }

  revalidatePath("/dashboard/freelancer/assessments");
  return {
    error: null,
    data: {
      score: scorePct,
      passed: mode === "certificate" && integrityEvaluation.status === "VIOLATION_CONFIRMED" ? false : passed,
      certificateId,
      totalQuestions,
      correctCount,
      mode,
      attemptId: attempt.id,
      integrityStatus: integrityEvaluation.status,
      integritySummary: integrityEvaluation.summary,
      violations: integrityEvaluation.violations,
    },
  };
}

/**
 * Submit Candidate Appeal against an integrity flag or 7-day cooldown
 */
export async function submitIntegrityAppeal(attemptId: string, reason: string) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to submit appeal." };
  }

  const cooldownKey = `cooldown:${user.id}`;
  const { data: cooldownRecord } = await adminClient
    .from("platform_settings")
    .select("value_json")
    .eq("key", cooldownKey)
    .maybeSingle();

  if (cooldownRecord?.value_json) {
    const updated = {
      ...cooldownRecord.value_json,
      appeal: {
        status: "SUBMITTED",
        submittedAt: new Date().toISOString(),
        reason: reason.trim(),
      },
    };

    await adminClient
      .from("platform_settings")
      .update({ value_json: updated })
      .eq("key", cooldownKey);
  }

  const { data: attempt } = await adminClient
    .from("assessment_attempts")
    .select("id, user_agent")
    .eq("id", attemptId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (attempt?.user_agent) {
    try {
      const meta = JSON.parse(attempt.user_agent);
      meta.appeal = {
        status: "SUBMITTED",
        submittedAt: new Date().toISOString(),
        reason: reason.trim(),
      };
      await adminClient
        .from("assessment_attempts")
        .update({ user_agent: JSON.stringify(meta) })
        .eq("id", attempt.id);
    } catch {
      // non-fatal
    }
  }

  revalidatePath("/dashboard/freelancer/assessments");
  revalidatePath("/admin/integrity");
  return { success: true };
}

/**
 * Admin Integrity Review Query: fetch all proctored assessment attempts for operations console
 */
export async function getAdminIntegrityReviews() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required", reviews: [] };
  }

  const { data: attempts = [], error } = await adminClient
    .from("assessment_attempts")
    .select(`
      id,
      assessment_id,
      user_id,
      started_at,
      submitted_at,
      status,
      score,
      percentage,
      passed,
      time_taken_seconds,
      user_agent,
      created_at,
      assessment:assessments(title, passing_score, skill_id)
    `)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return { error: error.message, reviews: [] };
  }

  const userIds = [...new Set((attempts || []).map((a: any) => a.user_id))];
  const { data: profiles = [] } = await adminClient
    .from("freelancer_profiles")
    .select("user_id, full_name, avatar_url")
    .in("user_id", userIds);

  const profileMap = new Map<string, any>();
  (profiles || []).forEach((p: any) => profileMap.set(p.user_id, p));

  const { data: cooldownRecords = [] } = await adminClient
    .from("platform_settings")
    .select("key, value_json")
    .like("key", "cooldown:%");

  const cooldownMap = new Map<string, any>();
  (cooldownRecords || []).forEach((c: any) => {
    const uId = c.key.replace("cooldown:", "").split(":")[0];
    cooldownMap.set(uId, c.value_json);
  });

  const reviews = (attempts || [])
    .map((att: any) => {
      let proctoring: any = null;
      try {
        if (att.user_agent && att.user_agent.startsWith("{")) {
          proctoring = JSON.parse(att.user_agent);
        }
      } catch {
        proctoring = null;
      }

      if (!proctoring || proctoring.mode !== "certificate") {
        return null;
      }

      const profile = profileMap.get(att.user_id);
      const cooldown = cooldownMap.get(att.user_id);

      return {
        id: att.id,
        assessmentId: att.assessment_id,
        assessmentTitle: att.assessment?.title || "Skill Evaluation",
        skillId: att.assessment?.skill_id,
        userId: att.user_id,
        candidateName: profile?.full_name || "Candidate",
        candidateAvatar: profile?.avatar_url || null,
        startedAt: att.started_at,
        submittedAt: att.submitted_at,
        score: att.score,
        passed: att.passed,
        timeTakenSeconds: att.time_taken_seconds,
        status: att.status,
        proctoring,
        cooldown: cooldown || null,
      };
    })
    .filter((item: any) => Boolean(item));

  return { error: null, reviews };
}

/**
 * Admin Action: Resolve integrity review (Clear false positive, confirm violation, lift cooldown)
 */
export async function resolveAdminIntegrityReview(
  attemptId: string,
  decision: "CLEARED" | "VIOLATION_CONFIRMED" | "LIFT_COOLDOWN",
  notes: string
) {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: "Authentication required to resolve review." };
  }

  const { data: attempt, error: fetchErr } = await adminClient
    .from("assessment_attempts")
    .select(`
      id,
      user_id,
      assessment_id,
      score,
      passed,
      user_agent,
      assessment:assessments(title, passing_score, skill_id)
    `)
    .eq("id", attemptId)
    .single();

  if (fetchErr || !attempt) {
    return { error: "Attempt record not found." };
  }

  let proctoringData: any = null;
  try {
    if (attempt.user_agent) {
      proctoringData = JSON.parse(attempt.user_agent);
    }
  } catch {
    proctoringData = null;
  }

  const updatedStatus: IntegrityReviewStatus =
    decision === "CLEARED"
      ? "CLEARED"
      : decision === "VIOLATION_CONFIRMED"
      ? "VIOLATION_CONFIRMED"
      : "CLEARED";

  if (proctoringData) {
    proctoringData.integrityStatus = updatedStatus;
    proctoringData.review = {
      decision: updatedStatus,
      reviewedBy: user.email || "Administrator",
      reviewedAt: new Date().toISOString(),
      notes: notes.trim(),
    };
    if (decision === "CLEARED" && proctoringData.appeal) {
      proctoringData.appeal.status = "APPROVED";
      proctoringData.appeal.adminNotes = notes.trim();
    } else if (decision === "VIOLATION_CONFIRMED" && proctoringData.appeal) {
      proctoringData.appeal.status = "REJECTED";
      proctoringData.appeal.adminNotes = notes.trim();
    }

    await adminClient
      .from("assessment_attempts")
      .update({
        user_agent: JSON.stringify(proctoringData),
        status: decision === "VIOLATION_CONFIRMED" ? "integrity_violation" : "completed",
      })
      .eq("id", attemptId);
  }

  // Manage Cooldown in platform_settings
  const cooldownKey = `cooldown:${attempt.user_id}:${attempt.assessment_id}`;
  const generalCooldownKey = `cooldown:${attempt.user_id}`;

  if (decision === "CLEARED" || decision === "LIFT_COOLDOWN") {
    await adminClient
      .from("platform_settings")
      .delete()
      .in("key", [cooldownKey, generalCooldownKey]);
  }

  if (decision === "CLEARED" && attempt.passed) {
    const { data: existingCert } = await adminClient
      .from("certificates")
      .select("id, certificate_id")
      .eq("attempt_id", attempt.id)
      .maybeSingle();

    if (!existingCert) {
      const certId = `CERT-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
      const { data: flProfile } = await adminClient
        .from("freelancer_profiles")
        .select("id, full_name")
        .eq("user_id", attempt.user_id)
        .maybeSingle();

      const candidateName = flProfile?.full_name || "Verified Professional";
      const scorePct = attempt.score || 0;
      const achievementLevel =
        scorePct >= 95
          ? "Top 2% Globally (Expert Distinction)"
          : scorePct >= 85
          ? "Top 5% Globally (Advanced Professional)"
          : "Verified Professional";

      await adminClient.from("certificates").insert({
        certificate_id: certId,
        user_id: attempt.user_id,
        attempt_id: attempt.id,
        skill_id: attempt.assessment?.skill_id,
        skill_name: attempt.assessment?.title,
        candidate_name: candidateName,
        score: scorePct,
        percentage: scorePct,
        achievement_level: achievementLevel,
        status: "active",
        verification_url: `/verify/certificate/${certId}`,
      });
    }
  }

  revalidatePath("/dashboard/freelancer/assessments");
  revalidatePath("/admin/integrity");
  return { success: true };
}

export interface CertificateSignatureConfig {
  primary: {
    name: string;
    title: string;
    organization: string;
    imageUrl?: string | null;
    isConfigured: boolean;
  };
  secondary?: {
    name: string;
    title: string;
    organization: string;
    imageUrl?: string | null;
    isConfigured: boolean;
  } | null;
  evaluator?: {
    name: string;
    title: string;
    organization: string;
    imageUrl?: string | null;
    isConfigured: boolean;
  } | null;
}

export interface AssessmentHistoryItem {
  id: string;
  assessmentId: string;
  assessmentTitle: string;
  mode: "practice" | "certificate";
  score: number;
  percentage: number;
  passed: boolean;
  status: string;
  dateFormatted: string;
  durationFormatted: string;
  retakeEligibility: {
    isEligible: boolean;
    cooldownUntil?: string | null;
    message: string;
  };
  certificateId?: string | null;
  certificateStatus?: string | null;
}

export interface VerifiedCertificateItem {
  id: string;
  certificateId: string;
  attemptId: string;
  skillName: string;
  candidateName: string;
  score: number;
  percentage: number;
  grade: string;
  achievementLevel: string;
  issuedAt: string;
  issuedDateFormatted: string;
  status: "active" | "revoked" | "expired";
  verificationUrl: string;
}

/**
 * Fetch complete assessment history (Practice & Verified) and genuine certificates for authenticated freelancer
 * Strictly private to the freelancer.
 */
export async function getFreelancerAssessmentHistory() {
  const supabase = (await createClient()) as any;
  const adminClient = (await createAdminClient()) as any;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: "Authentication required to view assessment history.",
      history: [] as AssessmentHistoryItem[],
      verifiedCertificates: [] as VerifiedCertificateItem[],
    };
  }

  // 1. Query all completed/expired/failed assessment attempts for user
  const { data: attempts = [], error: attErr } = await adminClient
    .from("assessment_attempts")
    .select(`
      id,
      assessment_id,
      user_id,
      started_at,
      submitted_at,
      expires_at,
      status,
      score,
      percentage,
      passed,
      time_taken_seconds,
      user_agent,
      created_at,
      assessment:assessments(id, title, duration_minutes, passing_score, skill_id)
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (attErr) {
    console.error("Failed to query assessment attempts:", attErr);
  }

  // 2. Query all genuine certificates earned by user
  const { data: certs = [] } = await adminClient
    .from("certificates")
    .select(`
      id,
      certificate_id,
      attempt_id,
      skill_id,
      skill_name,
      candidate_name,
      score,
      percentage,
      achievement_level,
      issued_at,
      status,
      verification_url,
      created_at
    `)
    .eq("user_id", user.id)
    .order("issued_at", { ascending: false });

  // Map of attempt_id -> certificate
  const certMap = new Map<string, any>();
  certs.forEach((c: any) => {
    if (c.attempt_id) certMap.set(c.attempt_id, c);
  });

  // 3. Query cooldown records for this user from platform_settings
  const { data: cooldownRows = [] } = await adminClient
    .from("platform_settings")
    .select("key, value, value_json")
    .like("key", `cooldown:${user.id}:%`);

  const nowMs = Date.now();

  const history: AssessmentHistoryItem[] = (attempts || []).map((att: any) => {
    let meta: any = {};
    try {
      meta = JSON.parse(att.user_agent || "{}");
    } catch {
      meta = {};
    }

    const mode: "practice" | "certificate" = meta.mode === "certificate" ? "certificate" : "practice";
    const linkedCert = certMap.get(att.id);

    // Compute formatted duration
    let durationFormatted = "";
    if (typeof att.time_taken_seconds === "number" && att.time_taken_seconds > 0) {
      const mins = Math.floor(att.time_taken_seconds / 60);
      const secs = att.time_taken_seconds % 60;
      durationFormatted = `${mins}m ${secs}s`;
    } else if (att.started_at && att.submitted_at) {
      const diffSecs = Math.max(
        0,
        Math.floor((new Date(att.submitted_at).getTime() - new Date(att.started_at).getTime()) / 1000)
      );
      const mins = Math.floor(diffSecs / 60);
      const secs = diffSecs % 60;
      durationFormatted = `${mins}m ${secs}s`;
    } else {
      durationFormatted = `${att.assessment?.duration_minutes || 35}m limit`;
    }

    // Retake eligibility calculation
    let isEligible = true;
    let nextEligibleDateStr: string | null = null;
    let eligibilityMessage = "Eligible to Retake";

    if (mode === "practice") {
      isEligible = true;
      eligibilityMessage = "Immediate retake available (Practice Mode)";
    } else {
      // Certificate mode: check 7-day cooldown
      const cdRow = (cooldownRows || []).find((r: any) => r.key === `cooldown:${user.id}:${att.assessment_id}`);
      if (cdRow?.value === "active" && cdRow.value_json?.cooldownUntil) {
        const cdMs = new Date(cdRow.value_json.cooldownUntil).getTime();
        if (nowMs < cdMs) {
          isEligible = false;
          nextEligibleDateStr = cdRow.value_json.cooldownUntil;
          const remainingDays = Math.ceil((cdMs - nowMs) / (24 * 60 * 60 * 1000));
          eligibilityMessage = `7-day retake cooldown active (${remainingDays}d remaining)`;
        } else {
          isEligible = true;
          eligibilityMessage = "Cooldown elapsed • Eligible for Verified Assessment";
        }
      } else {
        isEligible = true;
        eligibilityMessage = "Eligible for Verified Assessment";
      }
    }

    const dateFormatted = new Date(att.submitted_at || att.created_at || Date.now()).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    return {
      id: att.id,
      assessmentId: att.assessment_id,
      assessmentTitle: att.assessment?.title || "Skill Evaluation",
      mode,
      score: att.score || 0,
      percentage: Number(att.percentage || att.score || 0),
      passed: Boolean(att.passed),
      status: att.status,
      dateFormatted,
      durationFormatted,
      retakeEligibility: {
        isEligible,
        cooldownUntil: nextEligibleDateStr,
        message: eligibilityMessage,
      },
      certificateId: linkedCert?.certificate_id || null,
      certificateStatus: linkedCert?.status || null,
    };
  });

  const verifiedCertificates: VerifiedCertificateItem[] = (certs || []).map((c: any) => {
    const score = Number(c.score || c.percentage || 0);
    const grade =
      score >= 90
        ? "Distinction"
        : score >= 80
        ? "Merit"
        : score >= 70
        ? "Pass"
        : "Certified";

    return {
      id: c.id,
      certificateId: c.certificate_id,
      attemptId: c.attempt_id,
      skillName: c.skill_name,
      candidateName: c.candidate_name,
      score,
      percentage: Number(c.percentage || score),
      grade,
      achievementLevel: c.achievement_level || `Grade: ${grade}`,
      issuedAt: c.issued_at || c.created_at,
      issuedDateFormatted: new Date(c.issued_at || c.created_at || Date.now()).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      }),
      status: c.status as "active" | "revoked" | "expired",
      verificationUrl: `/verify/certificate/${c.certificate_id}`,
    };
  });

  return {
    error: null,
    history,
    verifiedCertificates,
  };
}

/**
 * Public certificate verification lookup
 * Resolves genuine certificate from Supabase, computes grade, generates official QR code,
 * and fetches authoritative signature configuration.
 * Never exposes private user info.
 */
export async function getCertificatePublicDetails(certificateId: string) {
  const adminClient = (await createAdminClient()) as any;
  const normalizedId = certificateId ? certificateId.trim() : "";

  if (!normalizedId) {
    return { found: false, certificate: null, error: "Missing credential identifier." };
  }

  const { data: cert, error: certErr } = await adminClient
    .from("certificates")
    .select(`
      id,
      certificate_id,
      user_id,
      attempt_id,
      skill_id,
      skill_name,
      candidate_name,
      score,
      percentage,
      achievement_level,
      issued_at,
      expires_at,
      status,
      verification_url,
      revoked_at,
      revoked_reason,
      created_at
    `)
    .ilike("certificate_id", normalizedId)
    .maybeSingle();

  if (certErr || !cert) {
    return { found: false, certificate: null, error: "Certificate record not found." };
  }

  const score = Number(cert.score || cert.percentage || 0);
  const grade =
    score >= 90
      ? "Distinction"
      : score >= 80
      ? "Merit"
      : score >= 70
      ? "Pass"
      : "Incomplete";

  const issuedDate = new Date(cert.issued_at || cert.created_at || Date.now());
  const issuedDateFormatted = issuedDate.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://weyvora.com";
  const canonicalVerificationUrl = `${appUrl}/verify/certificate/${cert.certificate_id}`;

  let qrCodeDataUrl = "";
  try {
    qrCodeDataUrl = await QRCode.toDataURL(canonicalVerificationUrl, {
      errorCorrectionLevel: "H",
      width: 320,
      margin: 1,
      color: {
        dark: "#0D1B3E",
        light: "#FFFFFF",
      },
    });
  } catch (qrErr) {
    console.error("Failed to generate QR code for certificate:", qrErr);
  }

  // Fetch signature authority settings from platform_settings
  const { data: sigSetting } = await adminClient
    .from("platform_settings")
    .select("value, value_json")
    .eq("key", "certificate_authority_config")
    .maybeSingle();

  const customConfig = sigSetting?.value_json as CertificateSignatureConfig | undefined;

  // Primary signature is Krishna Pandey, Founder, KrissDevHub Technologies / WEYVORA
  // Secondary / Evaluator signatures are rendered ONLY when genuinely configured in platform_settings
  const signatures: CertificateSignatureConfig = {
    primary: {
      name: customConfig?.primary?.name || "Krishna Pandey",
      title: customConfig?.primary?.title || "Founder, KrissDevHub Technologies / WEYVORA",
      organization: customConfig?.primary?.organization || "WEYVORA Credential Directorate",
      imageUrl: customConfig?.primary?.imageUrl || null,
      isConfigured: true,
    },
    secondary: customConfig?.secondary?.isConfigured
      ? {
          name: customConfig.secondary.name,
          title: customConfig.secondary.title,
          organization: customConfig.secondary.organization || "WEYVORA Certification Authority",
          imageUrl: customConfig.secondary.imageUrl || null,
          isConfigured: true,
        }
      : null,
    evaluator: customConfig?.evaluator?.isConfigured
      ? {
          name: customConfig.evaluator.name,
          title: customConfig.evaluator.title,
          organization: customConfig.evaluator.organization || "Independent Assessment Authority",
          imageUrl: customConfig.evaluator.imageUrl || null,
          isConfigured: true,
        }
      : null,
  };

  return {
    found: true,
    certificate: {
      id: cert.id,
      certificateId: cert.certificate_id,
      candidateName: cert.candidate_name,
      skillName: cert.skill_name,
      score,
      percentage: Number(cert.percentage || score),
      grade,
      achievementLevel: cert.achievement_level || `Grade: ${grade}`,
      issuedAt: cert.issued_at || cert.created_at,
      issuedDateFormatted,
      status: (cert.status || "active") as "active" | "revoked" | "expired",
      revokedAt: cert.revoked_at,
      revokedReason: cert.revoked_reason,
      verificationUrl: canonicalVerificationUrl,
      qrCodeDataUrl,
      signatures,
    },
  };
}

/**
 * Query genuine active certificates for a specific freelancer by userId
 * Used for public freelancer profiles and marketplace discovery.
 */
export async function getFreelancerPublicCredentials(userId: string) {
  const adminClient = (await createAdminClient()) as any;
  if (!userId) return [];

  const { data: certs = [] } = await adminClient
    .from("certificates")
    .select(`
      id,
      certificate_id,
      skill_name,
      candidate_name,
      score,
      percentage,
      achievement_level,
      issued_at,
      status,
      created_at
    `)
    .eq("user_id", userId)
    .eq("status", "active")
    .order("issued_at", { ascending: false });

  return (certs || []).map((c: any) => {
    const score = Number(c.score || c.percentage || 0);
    const grade =
      score >= 90 ? "Distinction" : score >= 80 ? "Merit" : "Pass";

    return {
      certificateId: c.certificate_id,
      skillName: c.skill_name,
      candidateName: c.candidate_name,
      score,
      grade,
      achievementLevel: c.achievement_level || `Grade: ${grade}`,
      issuedAt: c.issued_at || c.created_at,
      issuedDateFormatted: new Date(c.issued_at || c.created_at || Date.now()).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      }),
      status: c.status,
      verificationUrl: `/verify/certificate/${c.certificate_id}`,
    };
  });
}

/**
 * Bulk query genuine active certificates for a list of user IDs
 * Used to hydrate marketplace cards efficiently with a single query.
 */
export async function getBulkFreelancerCredentials(userIds: string[]) {
  const adminClient = (await createAdminClient()) as any;
  if (!userIds || userIds.length === 0) return {};

  const { data: certs = [] } = await adminClient
    .from("certificates")
    .select(`
      certificate_id,
      user_id,
      skill_name,
      score,
      percentage,
      achievement_level,
      issued_at,
      status
    `)
    .in("user_id", userIds)
    .eq("status", "active");

  const record: Record<string, any[]> = {};
  (certs || []).forEach((c: any) => {
    const list = record[c.user_id] || [];
    const score = Number(c.score || c.percentage || 0);
    const grade = score >= 90 ? "Distinction" : score >= 80 ? "Merit" : "Pass";
    list.push({
      certificateId: c.certificate_id,
      skillName: c.skill_name,
      score,
      grade,
      status: c.status,
      issuedAt: c.issued_at,
    });
    record[c.user_id] = list;
  });

  return record;
}
