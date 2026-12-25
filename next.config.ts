import type { NextConfig } from "next";

// What pages may load: this site, YouTube and Vimeo frames for lab articles, and https images (a
// post's cover may live elsewhere, which the post validator allows), plus Cloudflare Web Analytics,
// whose beacon script Cloudflare adds to each page and which reports to cloudflareinsights.com, and
// Google Analytics (src/lib/analytics.ts), without the addresses Google's ads would need.
// «كلّمنا» plays back the visitor's own recording from a blob: URL before it's sent, and the admin's
// notification worker is a script from this site.
// Scripts keep 'unsafe-inline' because Next's own bootstrap scripts are inline; nonces instead would
// make every page render per request. Development needs eval and the hot-reload socket, so it goes
// without.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  // the voice assistant: ElevenLabs' WebRTC (LiveKit) and its API
  "connect-src 'self' https://cloudflareinsights.com https://api.elevenlabs.io wss://livekit.rtc.elevenlabs.io https://livekit.rtc.elevenlabs.io https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com",
  "media-src 'self' https: blob:",
  "worker-src 'self'",
  "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'self'",
  "form-action 'self'",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  images: {
    unoptimized: true,
  },
  async redirects() {
    // the shoebox film's short address: its page lives in «الشروحات» (public/shoebox/ holds the page's files)
    return [
      { source: "/shoebox", destination: "/lab/shoebox-company-github-projects", permanent: false },
      // the night-shift film, the same way (public/night/)
      { source: "/night", destination: "/lab/night-shift-github-projects", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            // the microphone for this site only: «كلّمنا» records a voice message
            value: "camera=(), microphone=(self), geolocation=(), payment=(), usb=(), browsing-topics=()",
          },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY }]
            : []),
        ],
      },
      {
        source: "/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }],
      },
      {
        source: "/api/admin/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/api/leads",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/api/health",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
