import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getCertificatePublicDetails } from "@/app/actions/assessments";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ certificateId: string }> }
) {
  const { certificateId } = await context.params;
  const normalizedId = (certificateId || "").trim();

  const { found, certificate } = await getCertificatePublicDetails(normalizedId);

  const candidateName = found && certificate ? certificate.candidateName : "Verified Candidate";
  const skillName = found && certificate ? certificate.skillName : "Technical Skill Proficiency";
  const score = found && certificate ? `${certificate.score}%` : "100%";
  const grade = found && certificate ? certificate.grade : "Distinction";
  const certId = found && certificate ? certificate.certificateId : normalizedId;
  const isValid = found && certificate ? certificate.status === "active" : false;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0D1B3E",
          padding: "50px 60px",
          border: "12px solid #C8A261",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Subtle Watermark Shape */}
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            width: "500px",
            height: "500px",
            borderRadius: "50%",
            border: "24px solid rgba(200, 162, 97, 0.05)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "260px",
            fontWeight: 900,
            color: "rgba(200, 162, 97, 0.04)",
          }}
        >
          W
        </div>

        {/* Top Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: "1px solid rgba(200, 162, 97, 0.3)",
            paddingBottom: "24px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                backgroundColor: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "28px",
                fontWeight: 900,
                color: "#0D1B3E",
              }}
            >
              W
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span
                style={{
                  fontSize: "26px",
                  fontWeight: 900,
                  color: "#FFFFFF",
                  letterSpacing: "2px",
                }}
              >
                WEYVORA
              </span>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#C8A261",
                  letterSpacing: "3px",
                  textTransform: "uppercase",
                }}
              >
                Global Credential Registry
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 20px",
              borderRadius: "999px",
              backgroundColor: isValid ? "rgba(26, 122, 74, 0.25)" : "rgba(220, 38, 38, 0.25)",
              border: isValid ? "1px solid #1A7A4A" : "1px solid #DC2626",
              color: isValid ? "#4ADE80" : "#F87171",
              fontSize: "14px",
              fontWeight: 800,
              letterSpacing: "1px",
              textTransform: "uppercase",
            }}
          >
            {isValid ? "Authentic Verified Credential" : "Record Status: " + (certificate?.status || "Unknown")}
          </div>
        </div>

        {/* Certificate Center Content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center",
            padding: "10px 0",
          }}
        >
          <span
            style={{
              fontSize: "13px",
              fontWeight: 700,
              color: "#C8A261",
              letterSpacing: "4px",
              textTransform: "uppercase",
              marginBottom: "8px",
            }}
          >
            Certificate of Verified Skill Proficiency
          </span>

          <span
            style={{
              fontSize: "44px",
              fontWeight: 900,
              color: "#FFFFFF",
              letterSpacing: "-0.5px",
              marginBottom: "10px",
            }}
          >
            {candidateName}
          </span>

          <span
            style={{
              fontSize: "14px",
              color: "#A09D95",
              marginBottom: "16px",
            }}
          >
            has officially passed standardized evaluation and demonstrated professional mastery in
          </span>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 28px",
              borderRadius: "12px",
              backgroundColor: "rgba(255, 255, 255, 0.08)",
              border: "1px solid rgba(200, 162, 97, 0.4)",
              color: "#FFFFFF",
              fontSize: "20px",
              fontWeight: 800,
            }}
          >
            {skillName}
          </div>
        </div>

        {/* Bottom Audit Grid */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(200, 162, 97, 0.3)",
            paddingTop: "24px",
          }}
        >
          <div style={{ display: "flex", gap: "28px" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "10px", color: "#C8A261", textTransform: "uppercase", fontWeight: 700 }}>
                Score Achieved
              </span>
              <span style={{ fontSize: "20px", fontWeight: 900, color: "#4ADE80" }}>
                {score}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "10px", color: "#C8A261", textTransform: "uppercase", fontWeight: 700 }}>
                Official Grade
              </span>
              <span style={{ fontSize: "20px", fontWeight: 900, color: "#FFFFFF" }}>
                {grade}
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "10px", color: "#C8A261", textTransform: "uppercase", fontWeight: 700 }}>
                Evaluation Standard
              </span>
              <span style={{ fontSize: "16px", fontWeight: 800, color: "#FFFFFF", marginTop: "2px" }}>
                Proctored MCQ
              </span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <span style={{ fontSize: "11px", color: "#A09D95", fontFamily: "monospace" }}>
              Credential ID: {certId}
            </span>
            <span style={{ fontSize: "10px", color: "#C8A261", marginTop: "4px" }}>
              https://weyvora.com/verify/certificate/{certId}
            </span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}

