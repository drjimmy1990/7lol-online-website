import { Alexandria, Aref_Ruqaa, IBM_Plex_Mono, IBM_Plex_Sans_Arabic } from "next/font/google";

/**
 * One set of faces for every page. Each font exposes a CSS variable; canvas code reads
 * the variable at runtime because next/font renames the families.
 */

// variable font: every weight from 100 to 900
export const fontDisplay = Alexandria({
  variable: "--font-alexandria",
  subsets: ["arabic", "latin"],
  display: "swap",
});

export const fontBody = IBM_Plex_Sans_Arabic({
  variable: "--font-plex-arabic",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const fontMono = IBM_Plex_Mono({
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
});

export const fontVariables = [fontDisplay, fontBody, fontMono, fontHand]
  .map((f) => f.variable)
  .join(" ");
