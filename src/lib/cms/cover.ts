/**
 * The seeded guide covers (/media/guides/*) were drawn for the old light theme, so on the dark
 * site they give way to the code-drawn diagram cover. Covers uploaded from the admin still show.
 */
export function displayCoverUrl(coverImageUrl: string | null): string | null {
  if (!coverImageUrl || coverImageUrl.startsWith("/media/guides/")) return null;
  return coverImageUrl;
}
