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
          backgroundColor: "#F8F7F3",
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
            border: "2px solid #D9D6D0",
            borderRadius: "20px",
            padding: "54px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div
              style={{
                border: "1.5px solid #E86115",
                backgroundColor: "#FFF4EC",
                color: "#E86115",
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
                  backgroundColor: "#E86115",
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
              <span style={{ fontSize: "22px", fontWeight: 700, color: "#171717" }}>
                7lol.online
              </span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div
              style={{
                fontSize: "46px",
                fontWeight: 700,
                color: "#171717",
                lineHeight: 1.18,
              }}
            >
              {title}
            </div>
            <div style={{ fontSize: "22px", color: "#6B6862", lineHeight: 1.45 }}>{subtitle}</div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1.5px solid #E5E2DC",
              paddingTop: "22px",
              fontSize: "16px",
              color: "#6B6862",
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
