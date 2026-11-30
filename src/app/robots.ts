import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/config";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/api/uploads/", "/api/og/"],
        disallow: ["/admin", "/admin/", "/api/admin/", "/api/leads", "/showcases", "/showcases/", "/en/showcases", "/en/showcases/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
