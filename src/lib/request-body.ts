// Bodies for the public endpoints are a few hundred bytes; nginx lets up to 15 MB through (for
// admin image uploads). These read at most `maxBytes` and stop there, so a huge body costs nothing.

export type BodyResult<T> = { ok: true; value: T } | { ok: false; status: 400 | 413 };

/** The raw body as text, or 413 once it passes `maxBytes`. */
export async function readBodyText(request: Request, maxBytes: number): Promise<BodyResult<string>> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return { ok: false, status: 413 };
  if (!request.body) return { ok: true, value: "" };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, status: 413 };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, status: 400 };
  }
  return { ok: true, value: Buffer.concat(chunks).toString("utf8") };
}

/**
 * The raw body as bytes, or 413 once it passes `maxBytes` (a voice message upload). Kept apart
 * from readBodyText on purpose: six public routes read through that one.
 */
export async function readBodyBytes(request: Request, maxBytes: number): Promise<BodyResult<Uint8Array<ArrayBuffer>>> {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return { ok: false, status: 413 };
  if (!request.body) return { ok: true, value: new Uint8Array(0) };

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        return { ok: false, status: 413 };
      }
      chunks.push(value);
    }
  } catch {
    return { ok: false, status: 400 };
  }
  return { ok: true, value: new Uint8Array(Buffer.concat(chunks)) };
}

/** The body parsed as JSON: 413 past `maxBytes`, 400 when it isn't JSON. */
export async function readJsonBody(request: Request, maxBytes: number): Promise<BodyResult<unknown>> {
  const text = await readBodyText(request, maxBytes);
  if (!text.ok) return text;
  try {
    return { ok: true, value: JSON.parse(text.value) };
  } catch {
    return { ok: false, status: 400 };
  }
}
