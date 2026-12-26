/**
 * The حلول أونلاين mark, used in every header: a 7 whose leg turns into the bowl of the letter «ح», so it reads
 * as «7lol» and as «حلول» at once. The 7 takes the text colour around it; the bowl is the brand's lime.
 * The master files are in the studio's brand kit (logos/); scripts/brand-assets.mjs draws the icons from the same shapes.
 */
export const BRAND_LIME = "#C8F031";
/** The two shapes in a 0 0 100 100 box. */
export const BRAND_SEVEN = "M18 17.5H84.01L52.96 54.2 43.04 45.8 55.99 30.5H18Z";
export const BRAND_BOWL = "M43.04 45.8A26.5 26.5 0 1 0 89.37 67.52L76.56 65.26A13.5 13.5 0 1 1 52.96 54.2Z";
/** The box that fits the mark with no space around it. */
export const BRAND_BOX = "17.7 17.5 72 72";

export function BrandMark() {
  return (
    <svg viewBox={BRAND_BOX} aria-hidden="true">
      <path d={BRAND_SEVEN} fill="currentColor" />
      <path d={BRAND_BOWL} fill={BRAND_LIME} />
    </svg>
  );
}

export const BRAND_MARK_SVG = `<svg viewBox="${BRAND_BOX}" aria-hidden="true"><path d="${BRAND_SEVEN}" fill="currentColor"/><path d="${BRAND_BOWL}" fill="${BRAND_LIME}"/></svg>`;
