/**
 * Small versions of the site's own pictures (/api/thumb): a topic's cover is 1200 or 1600 wide, and the home page
 * shows it a few hundred wide. Only two kinds of picture are served: the share cards in public/og/ and the
 * pictures uploaded from the admin. Anything else keeps its own address.
 */
export const THUMB_WIDTHS = [320, 640] as const;
export type ThumbWidth = (typeof THUMB_WIDTHS)[number];

const MAX_LENGTH = 200;
const PICTURE = /\.(?:jpg|jpeg|png|webp)$/;
/** One folder or file name: letters, digits, dash, underscore and dots, never starting with a dot. */
const NAME = /^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/;

/** Where a picture's file is, for the two kinds this serves; null for every other address.
 * The address is checked piece by piece, so there is no way up out of the two folders. */
export function thumbSource(src: string): { kind: "og"; file: string } | { kind: "upload"; segments: string[] } | null {
  if (!src || src.length > MAX_LENGTH || !PICTURE.test(src)) return null;
  const parts = src.split("/");
  if (parts[0] !== "" || !parts.slice(1).every((part) => NAME.test(part))) return null;
  if (parts.length === 3 && parts[1] === "og") return { kind: "og", file: parts[2] };
  if (parts.length >= 4 && parts[1] === "api" && parts[2] === "uploads") return { kind: "upload", segments: parts.slice(3) };
  return null;
}

/** The address of a picture's small version, or the picture's own address when it is not one of ours. */
export const thumbUrl = (src: string, width: ThumbWidth): string =>
  thumbSource(src) ? `/api/thumb?src=${encodeURIComponent(src)}&w=${width}` : src;
