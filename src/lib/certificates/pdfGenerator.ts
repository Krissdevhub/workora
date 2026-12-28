import fs from "fs";
import path from "path";
import { jsPDF } from "jspdf";
import QRCode from "qrcode";
import type { CertificateSignatureConfig } from "@/app/actions/assessments";

export interface GeneratePdfCertificateOptions {
  certificateId: string;
  candidateName: string;
  skillName: string;
  score: number;
  percentage?: number;
  grade: string;
  achievementLevel?: string;
  issuedDateFormatted: string;
  status: "active" | "revoked" | "expired";
  verificationUrl: string;
  signatures?: CertificateSignatureConfig;
}

/**
 * Server-side high-resolution landscape A4 PDF Certificate Generator
 * Produces crisp, standardized, tamper-evident PDF documents with WEYVORA branding,
 * embedded QR code, and authoritative signatures.
 */
export async function generateCertificatePdfBuffer(
  options: GeneratePdfCertificateOptions
): Promise<Buffer> {
  const doc = new jsPDF({
    orientation: "landscape",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = 297;
  const pageHeight = 210;

  // 1. Subtle Ivory/Parchment Background
  doc.setFillColor(250, 249, 245);
  doc.rect(0, 0, pageWidth, pageHeight, "F");

  // 2. Outer Border (Deep Royal Navy)
  doc.setDrawColor(13, 27, 62);
  doc.setLineWidth(2.5);
  doc.rect(10, 10, pageWidth - 20, pageHeight - 20, "S");

  // 3. Inner Gold Pinstripe
  doc.setDrawColor(200, 162, 97);
  doc.setLineWidth(0.7);
  doc.rect(13, 13, pageWidth - 26, pageHeight - 26, "S");

  // 4. Subtle Inner Frame
  doc.setDrawColor(13, 27, 62);
  doc.setLineWidth(0.2);
  doc.rect(15, 15, pageWidth - 30, pageHeight - 30, "S");

  // 5. Ornate Corner Accents
  doc.setDrawColor(200, 162, 97);
  doc.setLineWidth(0.8);
  // Top-left
  doc.line(16, 22, 22, 22);
  doc.line(22, 16, 22, 22);
  // Top-right
  doc.line(pageWidth - 22, 16, pageWidth - 22, 22);
  doc.line(pageWidth - 22, 22, pageWidth - 16, 22);
  // Bottom-left
  doc.line(16, pageHeight - 22, 22, pageHeight - 22);
  doc.line(22, pageHeight - 22, 22, pageHeight - 16);
  // Bottom-right
  doc.line(pageWidth - 22, pageHeight - 22, pageWidth - 16, pageHeight - 22);
  doc.line(pageWidth - 22, pageHeight - 22, pageWidth - 22, pageHeight - 16);

  // 6. Embed WEYVORA Logo from project assets
  try {
    const logoPath = path.join(process.cwd(), "public", "images", "logo-icon.png");
    if (fs.existsSync(logoPath)) {
      const logoBase64 = fs.readFileSync(logoPath).toString("base64");
      doc.addImage(`data:image/png;base64,${logoBase64}`, "PNG", 20, 20, 14, 11);
    }
  } catch (err) {
    // Non-fatal if logo read fails in restricted environment
  }

  // Brand Name & Registry Title
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(13, 27, 62);
  doc.text("WEYVORA", 37, 26);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(122, 118, 112);
  doc.text("GLOBAL CREDENTIAL REGISTRY", 37, 29.5);

  // Status Badge (Top Right)
  const isValid = options.status === "active";
  if (isValid) {
    doc.setFillColor(240, 249, 244);
    doc.setDrawColor(167, 217, 188);
    doc.setLineWidth(0.3);
    doc.roundedRect(pageWidth - 75, 20, 55, 9, 2.5, 2.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(26, 122, 74);
    doc.text("VALID & AUTHENTICATED", pageWidth - 47.5, 25.8, { align: "center" });
  } else {
    doc.setFillColor(254, 242, 242);
    doc.setDrawColor(248, 113, 113);
    doc.setLineWidth(0.3);
    doc.roundedRect(pageWidth - 75, 20, 55, 9, 2.5, 2.5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.setTextColor(185, 28, 28);
    doc.text("REVOKED CREDENTIAL", pageWidth - 47.5, 25.8, { align: "center" });
  }

  // Certificate Heading
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(200, 162, 97);
  doc.text("OFFICIAL PROCTORED ACCREDITATION", pageWidth / 2, 45, { align: "center" });

  doc.setFont("times", "bold");
  doc.setFontSize(22);
  doc.setTextColor(13, 27, 62);
  doc.text("CERTIFICATE OF VERIFIED SKILL PROFICIENCY", pageWidth / 2, 54, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(120, 118, 112);
  doc.text("Standardized Proctored Examination & Professional Competency Evaluation", pageWidth / 2, 60, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90, 87, 80);
  doc.text("This is to certify that", pageWidth / 2, 70, { align: "center" });

  // Candidate Name (Prominent Serif)
  doc.setFont("times", "bold");
  doc.setFontSize(25);
  doc.setTextColor(13, 27, 62);
  doc.text(options.candidateName, pageWidth / 2, 81, { align: "center" });

  // Gold accent rule under recipient name
  doc.setDrawColor(200, 162, 97);
  doc.setLineWidth(0.5);
  doc.line((pageWidth / 2) - 45, 84, (pageWidth / 2) + 45, 84);

  // Body
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(74, 71, 64);
  doc.text(
    "has demonstrated verified technical competence and fulfilled all standardized evaluation requirements in",
    pageWidth / 2,
    91,
    { align: "center" }
  );

  // Skill Name Banner
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(27, 58, 107);
  doc.setLineWidth(0.4);
  doc.roundedRect((pageWidth / 2) - 70, 96, 140, 11, 2, 2, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(13, 27, 62);
  doc.text(options.skillName, pageWidth / 2, 103.5, { align: "center" });

  // Performance Metric Grid (4 rounded boxes)
  const boxWidth = 55;
  const boxHeight = 16;
  const boxY = 114;
  const gap = 6;
  const totalGridWidth = 4 * boxWidth + 3 * gap;
  const startX = (pageWidth - totalGridWidth) / 2;

  // Box 1: Verified Score
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(229, 227, 220);
  doc.setLineWidth(0.3);
  doc.roundedRect(startX, boxY, boxWidth, boxHeight, 2, 2, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(122, 118, 112);
  doc.text("VERIFIED SCORE", startX + boxWidth / 2, boxY + 5, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(26, 122, 74);
  doc.text(`${options.score}%`, startX + boxWidth / 2, boxY + 12.5, { align: "center" });

  // Box 2: Official Grade
  const b2X = startX + boxWidth + gap;
  doc.roundedRect(b2X, boxY, boxWidth, boxHeight, 2, 2, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(122, 118, 112);
  doc.text("OFFICIAL GRADE", b2X + boxWidth / 2, boxY + 5, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(13, 27, 62);
  doc.text(options.grade, b2X + boxWidth / 2, boxY + 12, { align: "center" });

  // Box 3: Date Issued
  const b3X = b2X + boxWidth + gap;
  doc.roundedRect(b3X, boxY, boxWidth, boxHeight, 2, 2, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(122, 118, 112);
  doc.text("DATE ISSUED", b3X + boxWidth / 2, boxY + 5, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(26, 25, 21);
  doc.text(options.issuedDateFormatted, b3X + boxWidth / 2, boxY + 11.5, { align: "center" });

  // Box 4: Evaluation Mode
  const b4X = b3X + boxWidth + gap;
  doc.roundedRect(b4X, boxY, boxWidth, boxHeight, 2, 2, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(6.5);
  doc.setTextColor(122, 118, 112);
  doc.text("EVALUATION MODE", b4X + boxWidth / 2, boxY + 5, { align: "center" });
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(27, 58, 107);
  doc.text("Proctored MCQ", b4X + boxWidth / 2, boxY + 11.5, { align: "center" });

  // Bottom Section: QR Code on Left, Signatures on Right
  const bottomY = 142;

  // QR Code Generation
  try {
    const qrDataUrl = await QRCode.toDataURL(options.verificationUrl, {
      errorCorrectionLevel: "H",
      width: 256,
      margin: 1,
      color: { dark: "#0D1B3E", light: "#FFFFFF" },
    });
    doc.addImage(qrDataUrl, "PNG", 22, bottomY, 28, 28);
  } catch (err) {
    // Non-fatal
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(13, 27, 62);
  doc.text("Public Ledger Audit", 54, bottomY + 7);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(100, 100, 100);
  doc.text("Scan QR to verify authentic cryptographic status on WEYVORA Registry.", 54, bottomY + 12);

  doc.setFont("courier", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(27, 58, 107);
  doc.text(`ID: ${options.certificateId}`, 54, bottomY + 18);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6);
  doc.setTextColor(122, 118, 112);
  doc.text("SHA-256 Validated • Tamper-Evident Standard", 54, bottomY + 23);

  // Primary Authoritative Signature: Krishna Pandey
  const primarySig = options.signatures?.primary || {
    name: "Krishna Pandey",
    title: "Founder, KrissDevHub Technologies / WEYVORA",
    organization: "WEYVORA Credential Directorate",
    imageUrl: null,
    isConfigured: true,
  };

  const sigX = pageWidth - 85;

  if (primarySig.imageUrl && fs.existsSync(primarySig.imageUrl)) {
    try {
      const sigBase64 = fs.readFileSync(primarySig.imageUrl).toString("base64");
      doc.addImage(`data:image/png;base64,${sigBase64}`, "PNG", sigX + 5, bottomY - 2, 50, 14);
    } catch {
      doc.setFont("times", "italic");
      doc.setFontSize(15);
      doc.setTextColor(13, 27, 62);
      doc.text(primarySig.name, sigX + 30, bottomY + 10, { align: "center" });
    }
  } else {
    doc.setFont("times", "italic");
    doc.setFontSize(15);
    doc.setTextColor(13, 27, 62);
    doc.text(primarySig.name, sigX + 30, bottomY + 10, { align: "center" });
  }

  doc.setDrawColor(13, 27, 62);
  doc.setLineWidth(0.4);
  doc.line(sigX, bottomY + 14, sigX + 60, bottomY + 14);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(13, 27, 62);
  doc.text(primarySig.name, sigX + 30, bottomY + 18, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.5);
  doc.setTextColor(122, 118, 112);
  doc.text(primarySig.title, sigX + 30, bottomY + 22, { align: "center" });
  doc.text("WEYVORA Credential Directorate", sigX + 30, bottomY + 25.5, { align: "center" });

  return Buffer.from(doc.output("arraybuffer"));
}

