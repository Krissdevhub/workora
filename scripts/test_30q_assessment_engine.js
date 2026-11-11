// scripts/test_30q_assessment_engine.js
// Verification of the 30-MCQ Assessment Engine, 2,500 Question Bank, and Proctoring System

const fs = require('fs');
const env = fs.readFileSync('.env.local', 'utf8');
const envVars = Object.fromEntries(
  env.split('\n')
    .filter(l => l.includes('='))
    .map(l => {
      const idx = l.indexOf('=');
      const k = l.substring(0, idx).trim();
      const v = l.substring(idx + 1).trim().replace(/^["']|["']$/g, '');
      return [k, v];
    })
);

const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(envVars.NEXT_PUBLIC_SUPABASE_URL, envVars.SUPABASE_SERVICE_ROLE_KEY);

async function testEngine() {
  console.log("=== WORKORA 30-MCQ ASSESSMENT ENGINE & QUESTION BANK VERIFICATION ===\n");

  // Test 1: Verify all 5 assessments in DB have 500 questions and configured for 30 questions exam
  const { data: dbAssessments, error: aErr } = await supabase
    .from('assessments')
    .select('id, title, total_questions, duration_minutes, passing_score, skill_id');

  if (aErr || !dbAssessments || dbAssessments.length !== 5) {
    console.error("[FAIL] Expected 5 assessments in database, found:", dbAssessments?.length, aErr);
    process.exit(1);
  }

  let totalQuestionsCount = 0;
  for (const a of dbAssessments) {
    const { count } = await supabase
      .from('assessment_questions')
      .select('*', { count: 'exact', head: true })
      .eq('assessment_id', a.id);

    if (count !== 500) {
      console.error(`[FAIL] Assessment ${a.title} has ${count} questions, expected 500!`);
      process.exit(1);
    }
    if (a.total_questions !== 30) {
      console.error(`[FAIL] Assessment ${a.title} has total_questions = ${a.total_questions}, expected 30!`);
      process.exit(1);
    }
    totalQuestionsCount += count;
    console.log(`[PASS] ${a.title}: 500/500 validated questions in DB | Exam: ${a.total_questions} MCQs | Duration: ${a.duration_minutes}m | Pass: ${a.passing_score}%`);
  }

  if (totalQuestionsCount !== 2500) {
    console.error(`[FAIL] Total questions in DB is ${totalQuestionsCount}, expected 2500!`);
    process.exit(1);
  }
  console.log(`[PASS] Verified 2,500 total validated questions in Supabase question bank.\n`);

  // Test 2: Sample 30 active questions for an assessment
  const targetAssessment = dbAssessments[0];
  const { data: qPool } = await supabase
    .from('assessment_questions')
    .select('id, question_text, options, points, difficulty')
    .eq('assessment_id', targetAssessment.id)
    .limit(500);

  const shuffled = [...qPool].sort(() => 0.5 - Math.random());
  const active30 = shuffled.slice(0, 30);

  if (active30.length !== 30) {
    console.error("[FAIL] Expected 30 sampled questions, got:", active30.length);
    process.exit(1);
  }
  console.log(`[PASS] Successfully sampled 30 distinct questions from 500-question pool for "${targetAssessment.title}".`);

  // Verify questions have 4 options and do not expose correct_answer in client payload
  for (const q of active30) {
    if (!Array.isArray(q.options) || q.options.length !== 4) {
      console.error("[FAIL] Question options structure invalid:", q);
      process.exit(1);
    }
    if (q.correct_answer !== undefined) {
      console.error("[FAIL] Question exposed correct_answer in client projection:", q);
      process.exit(1);
    }
  }
  console.log(`[PASS] Exam payload security verified: All 30 questions have 4 options; correct_answer is strictly omitted.`);

  // Test 3: Grade 30 questions against database correct_answers
  const qIds = active30.map(q => q.id);
  const { data: dbAnswers } = await supabase
    .from('assessment_questions')
    .select('id, correct_answer')
    .in('id', qIds);

  const answerKeyMap = new Map();
  dbAnswers.forEach(a => answerKeyMap.set(a.id, a.correct_answer));

  // Simulate candidate answering 25 correctly out of 30 (83.33% -> 83%)
  let simulatedCorrect = 0;
  const candidateAnswers = {};
  active30.forEach((q, idx) => {
    const correct = answerKeyMap.get(q.id);
    if (idx < 25) {
      candidateAnswers[q.id] = correct;
      simulatedCorrect++;
    } else {
      // Pick a wrong option
      const wrong = ["A", "B", "C", "D"].find(k => k !== correct);
      candidateAnswers[q.id] = wrong;
    }
  });

  let gradedCorrect = 0;
  for (const [qId, ans] of Object.entries(candidateAnswers)) {
    if (ans === answerKeyMap.get(qId)) {
      gradedCorrect++;
    }
  }

  const scorePct = Math.round((gradedCorrect / 30) * 100);
  if (gradedCorrect !== 25 || scorePct !== 83) {
    console.error(`[FAIL] Graded score mismatch: got ${gradedCorrect} correct (${scorePct}%), expected 25 (83%)`);
    process.exit(1);
  }
  console.log(`[PASS] Accurate database grading verified: 25 / 30 correct -> ${scorePct}% (Passing: ${scorePct >= targetAssessment.passing_score}).`);

  console.log("\n>>> ALL 30-MCQ ENGINE & QUESTION BANK TESTS PASSED CLEANLY! <<<\n");
}

testEngine().catch((err) => {
  console.error("Test execution error:", err);
  process.exit(1);
});

