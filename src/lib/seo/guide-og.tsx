import { ImageResponse } from "next/og";
import { getPostBySlug } from "@/lib/cms/repository";
import { POST_CATEGORY_LABELS } from "@/lib/cms/types";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export async function renderGuideOgImage(slug: string) {
  const post = await getPostBySlug(slug);
  const title = post?.titleEn ?? "7lol.online Engineering Guide";
  const subtitle =
    post?.descriptionEn ??
    "Practical architecture blueprints on systems, mobile apps, and production AI bots.";
  const category = post ? POST_CATEGORY_LABELS[post.category].en.toUpperCase() : "GUIDE";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          backgroundColor: "#F8FAFC",
          padding: "44px",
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
            border: "2px solid #CBD5E1",
            borderRadius: "20px",
            padding: "54px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div
              style={{
                border: "1.5px solid #2563EB",
                backgroundColor: "#EFF6FF",
                color: "#2563EB",
                borderRadius: "8px",
                padding: "8px 16px",
                fontSize: "16px",
                fontWeight: 700,
              }}
            >
              {category}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "8px",
                  backgroundColor: "#2563EB",
                  color: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "20px",
                  fontWeight: 700,
                }}
              >
                7
              </div>
              <span style={{ fontSize: "22px", fontWeight: 700, color: "#0F172A" }}>
                7lol.online
              </span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div
              style={{
                fontSize: "46px",
                fontWeight: 700,
                color: "#0F172A",
                lineHeight: 1.18,
              }}
            >
              {title}
            </div>
            <div style={{ fontSize: "22px", color: "#475569", lineHeight: 1.45 }}>{subtitle}</div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1.5px solid #E2E8F0",
              paddingTop: "22px",
              fontSize: "16px",
              color: "#64748B",
            }}
          >
            <span>7LOL.ONLINE ENGINEERING BLUEPRINT</span>
            <span>{post?.readTimeEn ?? "Deep Technical Guide"}</span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
