import { Resend } from "resend";

export interface EmailSendResult {
  sent: boolean;
  messageId?: string;
  skippedReason?: string;
  error?: string;
}

export interface VerificationDecisionEmailParams {
  toEmail: string;
  recipientName: string;
  role: "client" | "freelancer";
  decision: "verified" | "rejected";
  notes?: string;
  dashboardPath?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getAppBaseUrl(): string {
  const configured =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "http://localhost:3000";

  return configured.replace(/\/$/, "");
}

function resolveFromAddress(): string {
  const raw = (process.env.EMAIL_FROM || "").trim();
  if (!raw) return "WEYVORA <onboarding@resend.dev>";
  if (raw.includes("<") && raw.includes(">")) return raw;
  return `WEYVORA <${raw}>`;
}

/**
 * Sends a transactional verification approval/rejection email via Resend.
 * Non-blocking by design: returns structured delivery status so DB approval
 * never fails if email credentials are temporarily missing or rate-limited.
 */
export async function sendAccountVerificationDecisionEmail(
  params: VerificationDecisionEmailParams
): Promise<EmailSendResult> {
  const toEmail = (params.toEmail || "").trim();
  if (!toEmail || !toEmail.includes("@")) {
    return { sent: false, skippedReason: "Missing or invalid recipient email address" };
  }

  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!apiKey) {
    console.warn(
      `[WEYVORA Email] Skipping verification ${params.decision} email to ${toEmail}: RESEND_API_KEY is not configured.`
    );
    return {
      sent: false,
      skippedReason: "RESEND_API_KEY is not configured in environment variables",
    };
  }

  const appName = (process.env.NEXT_PUBLIC_APP_NAME || "WEYVORA").trim();
  const baseUrl = getAppBaseUrl();
  const roleLabel = params.role === "client" ? "Client" : "Freelancer";
  const targetPath =
    params.dashboardPath ||
    (params.role === "client" ? "/dashboard/client" : "/dashboard/freelancer");
  const actionUrl = `${baseUrl}${targetPath.startsWith("/") ? targetPath : `/${targetPath}`}`;
  const loginUrl = `${baseUrl}/login`;

  const safeName = escapeHtml(params.recipientName || "Member");
  const safeAppName = escapeHtml(appName);
  const safeRole = escapeHtml(roleLabel);
  const safeNotes = escapeHtml((params.notes || "").trim());
  const safeActionUrl = escapeHtml(actionUrl);
  const safeLoginUrl = escapeHtml(loginUrl);

  const isApproved = params.decision === "verified";
  const subject = isApproved
    ? `Your ${appName} ${roleLabel} Account is Approved & Activated`
    : `Update on Your ${appName} ${roleLabel} Verification Request`;

  const html = isApproved
    ? `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #F8F7F4; padding: 32px 16px; color: #1A1915;">
        <div style="max-width: 560px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #E5E3DC; border-radius: 14px; overflow: hidden;">
          <div style="background-color: #1B3A6B; padding: 24px 28px; color: #FFFFFF;">
            <div style="font-size: 18px; font-weight: 700; letter-spacing: -0.01em;">${safeAppName}</div>
            <div style="font-size: 12px; opacity: 0.85; margin-top: 4px;">${safeRole} Account Activated</div>
          </div>
          <div style="padding: 28px; line-height: 1.6; font-size: 14px;">
            <p style="margin: 0 0 14px;">Hi <strong>${safeName}</strong>,</p>
            <p style="margin: 0 0 14px;">Great news! Our WEYVORA Trust &amp; Quality team has reviewed and <strong>approved</strong> your ${safeRole} profile.</p>
            <p style="margin: 0 0 20px;">Your workspace is now fully unlocked — you can sign in anytime to manage your projects, proposals, contracts, and wallet.</p>
            ${
              safeNotes
                ? `<div style="background-color: #F8F7F4; border-left: 3px solid #1B3A6B; padding: 12px 14px; border-radius: 6px; margin-bottom: 20px; font-size: 13px; color: #4A4740;"><strong>Reviewer Note:</strong> ${safeNotes}</div>`
                : ""
            }
            <div style="margin: 24px 0;">
              <a href="${safeActionUrl}" style="display: inline-block; background-color: #1B3A6B; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 14px; padding: 12px 22px; border-radius: 8px;">Open ${safeRole} Dashboard</a>
            </div>
            <p style="margin: 16px 0 0; font-size: 12px; color: #7A7670;">If you are signed out, log in first at <a href="${safeLoginUrl}" style="color: #1B3A6B;">${safeLoginUrl}</a>.</p>
          </div>
          <div style="background-color: #F8F7F4; border-top: 1px solid #E5E3DC; padding: 14px 28px; font-size: 11px; color: #7A7670;">
            &copy; ${new Date().getFullYear()} ${safeAppName}. Automated account notification.
          </div>
        </div>
      </div>
    `
    : `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #F8F7F4; padding: 32px 16px; color: #1A1915;">
        <div style="max-width: 560px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #E5E3DC; border-radius: 14px; overflow: hidden;">
          <div style="background-color: #7F1D1D; padding: 24px 28px; color: #FFFFFF;">
            <div style="font-size: 18px; font-weight: 700;">${safeAppName} Verification Update</div>
            <div style="font-size: 12px; opacity: 0.9; margin-top: 4px;">Action Required for ${safeRole} Review</div>
          </div>
          <div style="padding: 28px; line-height: 1.6; font-size: 14px;">
            <p style="margin: 0 0 14px;">Hi <strong>${safeName}</strong>,</p>
            <p style="margin: 0 0 14px;">Our WEYVORA Trust &amp; Quality team could not approve your ${safeRole} verification request at this time.</p>
            ${
              safeNotes
                ? `<div style="background-color: #FEF2F2; border-left: 3px solid #DC2626; padding: 12px 14px; border-radius: 6px; margin-bottom: 20px; font-size: 13px; color: #7F1D1D;"><strong>Reason / Reviewer Note:</strong> ${safeNotes}</div>`
                : ""
            }
            <p style="margin: 0; font-size: 13px; color: #4A4740;">Please reply or contact <strong>compliance@weyvora.com</strong> for clarification or next steps.</p>
          </div>
        </div>
      </div>
    `;

  const text = isApproved
    ? `Hi ${params.recipientName || "Member"},\n\nYour ${appName} ${roleLabel} profile has been reviewed and approved. Your workspace is now active.\n\nOpen your dashboard: ${actionUrl}${params.notes ? `\n\nReviewer Note: ${params.notes}` : ""}`
    : `Hi ${params.recipientName || "Member"},\n\nYour ${appName} ${roleLabel} verification request was not approved.${params.notes ? `\n\nReason: ${params.notes}` : ""}\n\nPlease contact compliance@weyvora.com for assistance.`;

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: resolveFromAddress(),
      to: [toEmail],
      subject,
      html,
      text,
    });

    if (error) {
      console.error("[WEYVORA Email] Resend API returned error:", error);
      return { sent: false, error: error.message || "Resend delivery failed" };
    }

    return { sent: true, messageId: data?.id };
  } catch (err: any) {
    console.error("[WEYVORA Email] Exception sending verification email:", err);
    return { sent: false, error: err?.message || "Unexpected email error" };
  }
}

export interface NewProjectAdminEmailParams {
  adminEmails: string[];
  projectId: string;
  projectTitle: string;
  projectType: string;
  budgetMin: number | null | undefined;
  budgetMax: number | null | undefined;
  currency: string;
  clientName: string;
  clientCompany?: string | null;
  clientEmail?: string | null;
  description: string;
}

/**
 * Sends a notification email to platform administrators whenever a client submits a new project.
 */
export async function sendNewProjectAdminNotificationEmail(
  params: NewProjectAdminEmailParams
): Promise<EmailSendResult> {
  const recipients = Array.from(
    new Set(
      (params.adminEmails || [])
        .map((e) => (e || "").trim().toLowerCase())
        .filter((e) => e.includes("@"))
    )
  );

  if (recipients.length === 0) {
    return { sent: false, skippedReason: "No valid admin recipient emails found" };
  }

  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!apiKey) {
    console.warn(
      `[WEYVORA Email] Skipping new project admin email for ${params.projectId}: RESEND_API_KEY is not configured.`
    );
    return {
      sent: false,
      skippedReason: "RESEND_API_KEY is not configured in environment variables",
    };
  }

  const appName = (process.env.NEXT_PUBLIC_APP_NAME || "WEYVORA").trim();
  const baseUrl = getAppBaseUrl();
  const adminProjectsUrl = `${baseUrl}/super-admin/projects`;
  const safeTitle = escapeHtml(params.projectTitle);
  const safeClient = escapeHtml(params.clientName || "Client");
  const safeCompany = escapeHtml(params.clientCompany || "Independent Client");
  const safeEmail = escapeHtml(params.clientEmail || "Not specified");
  const safeCurrency = escapeHtml(params.currency || "USD");
  const safeType = escapeHtml(params.projectType === "hourly" ? "Hourly" : "Fixed Price");
  const safeSnippet = escapeHtml((params.description || "").slice(0, 400));

  const budgetText =
    params.budgetMin && params.budgetMax
      ? `${safeCurrency} ${Number(params.budgetMin).toLocaleString()} – ${Number(params.budgetMax).toLocaleString()}`
      : `${safeCurrency} ${Number(params.budgetMin || params.budgetMax || 0).toLocaleString()}`;

  const subject = `[${appName}] New Client Project: ${params.projectTitle}`;
  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #F8F7F4; padding: 32px 16px; color: #1A1915;">
      <div style="max-width: 580px; margin: 0 auto; background-color: #FFFFFF; border: 1px solid #E5E3DC; border-radius: 14px; overflow: hidden;">
        <div style="background-color: #1B3A6B; padding: 22px 26px; color: #FFFFFF;">
          <div style="font-size: 16px; font-weight: 700;">${escapeHtml(appName)} — New Client Project Submitted</div>
          <div style="font-size: 12px; opacity: 0.85; margin-top: 4px;">Action needed: review &amp; match within 2 business days</div>
        </div>
        <div style="padding: 24px 26px; font-size: 14px; line-height: 1.6;">
          <p style="margin: 0 0 12px;">A client has submitted a new project on ${escapeHtml(appName)}:</p>
          <div style="background-color: #F8F7F4; border: 1px solid #E5E3DC; border-radius: 10px; padding: 14px; font-size: 13px; margin-bottom: 16px;">
            <div><strong>Project:</strong> ${safeTitle}</div>
            <div><strong>Client:</strong> ${safeClient} (${safeCompany})</div>
            <div><strong>Client Email:</strong> ${safeEmail}</div>
            <div><strong>Type / Budget:</strong> ${safeType} &bull; ${budgetText}</div>
            <div><strong>Project ID:</strong> ${escapeHtml(params.projectId)}</div>
          </div>
          <p style="margin: 0 0 8px; font-size: 12px; font-weight: 700; color: #4A4740; text-transform: uppercase;">Scope Summary</p>
          <p style="margin: 0 0 20px; font-size: 13px; color: #4A4740; white-space: pre-wrap;">${safeSnippet}${(params.description || "").length > 400 ? "..." : ""}</p>
          <a href="${escapeHtml(adminProjectsUrl)}" style="display: inline-block; background-color: #1B3A6B; color: #FFFFFF; text-decoration: none; font-weight: 600; font-size: 13px; padding: 11px 20px; border-radius: 8px;">Review in Super Admin</a>
        </div>
      </div>
    </div>
  `;

  const text = `New Client Project on ${appName}\n\nProject: ${params.projectTitle}\nClient: ${params.clientName} (${params.clientCompany || "Independent"})\nEmail: ${params.clientEmail || "N/A"}\nType: ${params.projectType}\nBudget: ${params.currency} ${params.budgetMin || ""} - ${params.budgetMax || ""}\nID: ${params.projectId}\n\nReview: ${adminProjectsUrl}`;

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from: resolveFromAddress(),
      to: recipients,
      subject,
      html,
      text,
    });

    if (error) {
      console.error("[WEYVORA Email] Resend admin project notification error:", error);
      return { sent: false, error: error.message || "Resend delivery failed" };
    }

    return { sent: true, messageId: data?.id };
  } catch (err: any) {
    console.error("[WEYVORA Email] Exception sending admin project email:", err);
    return { sent: false, error: err?.message || "Unexpected email error" };
  }
}
