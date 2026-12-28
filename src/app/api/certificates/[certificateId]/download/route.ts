import { NextRequest, NextResponse } from "next/server";
import { getCertificatePublicDetails } from "@/app/actions/assessments";
import { generateCertificatePdfBuffer } from "@/lib/certificates/pdfGenerator";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ certificateId: string }> }
) {
  try {
    const { certificateId } = await context.params;
    const normalizedId = (certificateId || "").trim();

    if (!normalizedId) {
      return NextResponse.json(
        { error: "Credential identifier is required." },
        { status: 400 }
      );
    }

    const { found, certificate, error } = await getCertificatePublicDetails(normalizedId);

    if (!found || !certificate) {
      return NextResponse.json(
        { error: error || "Certificate not found on WEYVORA Public Registry." },
        { status: 404 }
      );
    }

    // Generate real, high-resolution A4 landscape PDF
    const pdfBuffer = await generateCertificatePdfBuffer({
      certificateId: certificate.certificateId,
      candidateName: certificate.candidateName,
      skillName: certificate.skillName,
      score: certificate.score,
      percentage: certificate.percentage,
      grade: certificate.grade,
      achievementLevel: certificate.achievementLevel,
      issuedDateFormatted: certificate.issuedDateFormatted,
      status: certificate.status,
      verificationUrl: certificate.verificationUrl,
      signatures: certificate.signatures,
    });

    return new Response(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="WEYVORA-Certificate-${certificate.certificateId}.pdf"`,
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    });
  } catch (err: any) {
    console.error("PDF Download Route Error:", err);
    return NextResponse.json(
      { error: "Internal server error while compiling official certificate PDF." },
      { status: 500 }
    );
  }
}
