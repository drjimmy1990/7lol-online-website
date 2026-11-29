import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "7lol.online — حلول أونلاين",
    short_name: "7lol.online",
    description:
      "استوديو حلول أونلاين لبناء المواقع، تطبيقات الموبايل، أنظمة إدارة الأعمال المخصصة، وبوتات الذكاء الاصطناعي.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFFFF",
    theme_color: "#2563EB",
    lang: "ar",
    dir: "rtl",
    icons: [
      {
        src: "/icon.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
