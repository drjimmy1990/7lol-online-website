export type LocaleCode = "ar" | "en";

export interface LocalizedText {
  ar: string;
  en: string;
}

export function pickText(text: LocalizedText, locale: LocaleCode): string {
  return locale === "ar" ? text.ar : text.en;
}
