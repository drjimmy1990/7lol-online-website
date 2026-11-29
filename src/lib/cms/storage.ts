import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import sharp from "sharp";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const UPLOADS_ROOT = path.join(process.cwd(), "public", "uploads");

function sanitizeStem(name: string): string {
  const base = name.replace(/\.[^.]+$/, "");
  const clean = base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return clean || "image";
}

export interface StoredImageResult {
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  bytes: number;
  width: number | null;
  height: number | null;
}

export async function processAndStoreImage(file: File): Promise<StoredImageResult> {
  if (!ALLOWED_MIME.has(file.type)) {
    throw new Error("Unsupported image type. Allowed: JPEG, PNG, WebP, GIF, AVIF.");
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error("Image size must be between 1 byte and 10 MB.");
  }

  const inputBuffer = Buffer.from(await file.arrayBuffer());

  // Validate genuine image payload & optimize via Sharp -> WebP
  const pipeline = sharp(inputBuffer, { animated: file.type === "image/gif" }).rotate();
  const meta = await pipeline.metadata();
  if (!meta.format) {
    throw new Error("Invalid or corrupted image payload.");
  }

  const outputBuffer = await pipeline
    .resize({ width: 1600, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer();

  const outMeta = await sharp(outputBuffer).metadata();

  const now = new Date();
  const yyyy = String(now.getUTCFullYear());
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  const rand = crypto.randomBytes(4).toString("hex");
  const filename = `${sanitizeStem(file.name)}-${rand}.webp`;

  const relDir = path.join(yyyy, mm);
  const absDir = path.join(UPLOADS_ROOT, relDir);
  await fs.mkdir(absDir, { recursive: true });
  await fs.writeFile(path.join(absDir, filename), outputBuffer);

  return {
    filename: `${yyyy}/${mm}/${filename}`,
    originalName: file.name,
    url: `/api/uploads/${yyyy}/${mm}/${filename}`,
    mimeType: "image/webp",
    bytes: outputBuffer.length,
    width: outMeta.width ?? null,
    height: outMeta.height ?? null,
  };
}

export function resolveStoredImagePath(segments: string[]): string | null {
  if (!segments.length || segments.some((s) => !s || s === "." || s === ".." || s.includes("\\") || s.includes("/"))) {
    return null;
  }
  const root = path.resolve(UPLOADS_ROOT);
  const target = path.resolve(root, ...segments);
  if (!target.startsWith(`${root}${path.sep}`)) {
    return null;
  }
  return target;
}

export async function deleteStoredImage(relativeFilename: string): Promise<void> {
  const normalized = path.normalize(relativeFilename).replace(/^(\.\.(\/|\\|$))+/, "");
  const root = path.resolve(UPLOADS_ROOT);
  const absTarget = path.resolve(root, normalized);
  if (!absTarget.startsWith(`${root}${path.sep}`)) {
    throw new Error("Invalid file path");
  }
  try {
    await fs.unlink(absTarget);
  } catch {
    // Already removed
  }
}
