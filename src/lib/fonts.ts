import { Alexandria, Aref_Ruqaa, IBM_Plex_Mono, IBM_Plex_Sans_Arabic, Marhey, Playpen_Sans_Arabic } from "next/font/google";

/**
 * One set of faces for every page. Each font exposes a CSS variable; canvas code reads
 * the variable at runtime because next/font renames the families.
 *
 * `subsets` only decides what gets preloaded: every subset's file is still self-hosted and
 * served through unicode-range. Preloads: the Arabic files of the display, body, voice and
 * title faces, plus the Latin mono used by the journey's counter. Their Latin files load on
 * demand, and so do the handwritten notes, which are decoration and can swap in late.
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

// the voice: the big colloquial lines ("الفوضى دي ليها حل", "ده مثال واحد", "عندك فوضى؟")
// and the headings of the journey on «شغلنا» ("الأسامي مستخبية", "الشروحات.")
export const fontVoice = Marhey({
  // only the journey on «شغلنا» speaks in this face, and it sits below the first section: no preload
  preload: false,
  variable: "--font-marhey",
  subsets: ["arabic"],
  weight: "700",
  display: "swap",
});

// titles: project names, project page headings and every inner page's main heading
export const fontTitle = Playpen_Sans_Arabic({
  variable: "--font-playpen",
  subsets: ["arabic"],
  weight: "700",
  display: "swap",
});

// Latin only. The CSS names this family directly in --fm instead of using the variable: the
// variable carries next/font's fallback face (Arial, size-adjusted), and Arial has Arabic, so it
// would draw the Arabic in mono labels before the stack reached Plex Arabic. Turbopack ignores
// adjustFontFallback: false, so the fallback can't be switched off here.
export const fontMono = IBM_Plex_Mono({
  // small labels and the journey's counters: never the first thing on screen
  preload: false,
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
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
