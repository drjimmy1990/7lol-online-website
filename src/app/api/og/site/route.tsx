import { ImageResponse } from "next/og";

const PILLARS = ["Websites", "Mobile Apps", "Business Systems", "WhatsApp AI Bots", "Deep Tech AI"];

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#F8F7F3",
          padding: "48px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "100%",
            height: "100%",
            backgroundColor: "#FFFFFF",
            border: "2px solid #D9D6D0",
            borderRadius: "20px",
            padding: "56px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
              <div
                style={{
                  width: "48px",
                  height: "48px",
                  borderRadius: "10px",
                  backgroundColor: "#E86115",
                  color: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "26px",
                  fontWeight: 700,
                }}
              >
                7
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "26px", fontWeight: 700, color: "#171717" }}>
                  7lol.online
                </span>
                <span style={{ fontSize: "14px", color: "#6B6862", letterSpacing: "2px" }}>
                  SOFTWARE &amp; AI ENGINEERING STUDIO
                </span>
              </div>
            </div>
            <div
              style={{
                border: "1.5px solid #E86115",
                backgroundColor: "#FFF4EC",
                color: "#E86115",
                borderRadius: "999px",
                padding: "8px 18px",
                fontSize: "14px",
                fontWeight: 700,
              }}
            >
              CAIRO · EGYPT · MENA
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div
              style={{
                fontSize: "52px",
                fontWeight: 700,
                color: "#171717",
                lineHeight: 1.15,
              }}
            >
              Websites, Mobile Apps, Custom Systems &amp; Production AI Bots.
            </div>
            <div style={{ fontSize: "22px", color: "#6B6862", lineHeight: 1.4 }}>
              Clean bilingual architecture built for real daily operations — plus deep engineering
              guides.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "12px",
              borderTop: "1.5px solid #E5E2DC",
              paddingTop: "24px",
            }}
          >
            {PILLARS.map((pillar) => (
              <div
                key={pillar}
                style={{
                  border: "1.5px solid #D9D6D0",
                  backgroundColor: "#F8F7F3",
                  color: "#171717",
                  borderRadius: "8px",
                  padding: "8px 16px",
                  fontSize: "16px",
                  fontWeight: 600,
                }}
              >
                {pillar}
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
      },
    },
  );
}
