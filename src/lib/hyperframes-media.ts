export interface SolutionDemoMedia {
  videoUrl: string;
  posterUrl: string;
  durationSec: number;
}

const SOLUTION_DEMOS: Record<string, SolutionDemoMedia> = {
  "restaurant-pos-kitchen-os": {
    videoUrl: "/media/hyperframes/solutions/restaurant-pos-kitchen-os.mp4",
    posterUrl: "/media/hyperframes/solutions/restaurant-pos-kitchen-os-poster.webp",
    durationSec: 8,
  },
  "whatsapp-dialect-order-bot": {
    videoUrl: "/media/hyperframes/solutions/whatsapp-dialect-order-bot.mp4",
    posterUrl: "/media/hyperframes/solutions/whatsapp-dialect-order-bot-poster.webp",
    durationSec: 8,
  },
  "smart-ai-ecommerce-storefront": {
    videoUrl: "/media/hyperframes/solutions/smart-ai-ecommerce-storefront.mp4",
    posterUrl: "/media/hyperframes/solutions/smart-ai-ecommerce-storefront-poster.webp",
    durationSec: 8,
  },
  "merchant-companion-mobile-app": {
    videoUrl: "/media/hyperframes/solutions/merchant-companion-mobile-app.mp4",
    posterUrl: "/media/hyperframes/solutions/merchant-companion-mobile-app-poster.webp",
    durationSec: 8,
  },
  "multi-portal-legal-clinic-os": {
    videoUrl: "/media/hyperframes/solutions/multi-portal-legal-clinic-os.mp4",
    posterUrl: "/media/hyperframes/solutions/multi-portal-legal-clinic-os-poster.webp",
    durationSec: 8,
  },
  "production-ai-agent-pipeline": {
    videoUrl: "/media/hyperframes/solutions/production-ai-agent-pipeline.mp4",
    posterUrl: "/media/hyperframes/solutions/production-ai-agent-pipeline-poster.webp",
    durationSec: 8,
  },
};

export function getSolutionDemoMedia(slug: string): SolutionDemoMedia | null {
  return SOLUTION_DEMOS[slug] ?? null;
}

export const ATELIER_CINEMA_MEDIA = {
  scrubVideoUrl: "/media/hyperframes/atelier-scrub-reel.mp4",
  scrubPosterUrl: "/media/hyperframes/atelier-scrub-poster.webp",
  scrubDurationSec: 14,
  launchFilmUrl: "/media/hyperframes/7lol-launch-film-16x9.mp4",
  launchFilmPosterUrl: "/media/hyperframes/7lol-launch-film-16x9-poster.webp",
  launchFilmDurationSec: 34,
} as const;
