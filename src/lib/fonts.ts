import { Alexandria, Aref_Ruqaa, IBM_Plex_Mono, IBM_Plex_Sans_Arabic, Rakkas, Ruwudu } from "next/font/google";

/**
 * One set of faces for every page. Each font exposes a CSS variable; canvas code reads
 * the variable at runtime because next/font renames the families.
 *
 * `subsets` only decides what gets preloaded: every subset's file is still self-hosted and
 * served through unicode-range. Only the Arabic files of the faces seen above the fold are
 * preloaded, so the Latin parts, the mono labels and the handwritten notes load on demand.
 */

// UI: brand, nav, buttons, small headings. Variable font: every weight from 100 to 900
export const fontDisplay = Alexandria({
  variable: "--font-alexandria",
  subsets: ["arabic"],
  display: "swap",
});

export const fontBody = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// the big colloquial lines: the hero, "ده مثال واحد", "عندك فوضى؟". One weight only.
export const fontVoice = Rakkas({
  variable: "--font-rakkas",
  subsets: ["arabic"],
  weight: "400",
  display: "swap",
});

// titles: project names, section and page headings
export const fontTitle = Ruwudu({
  variable: "--font-ruwudu",
  subsets: ["arabic"],
  weight: "700",
  display: "swap",
});

export const fontMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  preload: false,
});

export const fontHand = Aref_Ruqaa({
  variable: "--font-aref-ruqaa",
  subsets: ["arabic"],
  weight: ["400"],
  display: "swap",
  preload: false,
});

export const fontVariables = [fontDisplay, fontBody, fontVoice, fontTitle, fontMono, fontHand]
  .map((f) => f.variable)
  .join(" ");
