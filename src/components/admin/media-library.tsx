"use client";

import * as React from "react";
import { Check, Copy, FileCode, Trash2 } from "lucide-react";
import { ImageUploader } from "@/components/admin/image-uploader";
import type { CmsMediaAsset } from "@/lib/cms/types";
import { formatBytes } from "@/lib/cms/format";

export function MediaLibrary({
  media,
  onMediaChange,
}: {
  media: CmsMediaAsset[];
  onMediaChange: (next: CmsMediaAsset[]) => void;
}) {
  const [altAr, setAltAr] = React.useState("");
  const [altEn, setAltEn] = React.useState("");
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleDelete = async (asset: CmsMediaAsset) => {
    if (!window.confirm(`Delete "${asset.originalName}" from disk and library?`)) return;
    const res = await fetch(`/api/admin/media/${asset.id}`, { method: "DELETE" });
    if (res.ok) {
      onMediaChange(media.filter((m) => m.id !== asset.id));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Media Library ({media.length})</h2>
        <p className="text-xs text-muted-foreground">
          Every uploaded PNG, JPG, or pasted screenshot is automatically optimized via Sharp to crisp WebP (≤1600px, EXIF stripped).
        </p>
      </div>

      {/* Upload Dropzone */}
      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            dir="rtl"
            value={altAr}
            onChange={(e) => setAltAr(e.target.value)}
            placeholder="وصف الصورة بالعربية (اختياري — للـ SEO)"
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground outline-none focus-visible:border-primary"
          />
          <input
            type="text"
            dir="ltr"
            value={altEn}
            onChange={(e) => setAltEn(e.target.value)}
            placeholder="English alt caption (optional — for SEO)"
            className="h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground outline-none focus-visible:border-primary"
          />
        </div>
        <ImageUploader
          altAr={altAr}
          altEn={altEn}
          onUploaded={(asset) => {
            onMediaChange([asset, ...media]);
            setAltAr("");
            setAltEn("");
          }}
        />
      </div>

      {/* Asset Grid */}
      {media.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          No images uploaded yet. Drop images above or paste a screenshot with Ctrl+V.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {media.map((asset) => {
            const mdSnippet = `![${asset.altEn || asset.altAr || asset.originalName}](${asset.url})`;
            return (
              <div
                key={asset.id}
                className="flex flex-col overflow-hidden rounded-xl border border-border bg-card"
              >
                <div className="h-40 w-full overflow-hidden border-b border-border bg-surface-subtle">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset.url}
                    alt={asset.altEn || asset.originalName}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col gap-2 p-3">
                  <p className="truncate text-xs font-medium text-foreground">
                    {asset.originalName}
                  </p>
                  <p className="truncate font-mono text-[11px] text-muted-foreground" dir="ltr">
                    {asset.url}
                  </p>
                  <div className="flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                    <span>
                      {asset.width && asset.height ? `${asset.width}×${asset.height}` : "WebP"}
                    </span>
                    <span>{formatBytes(asset.bytes)}</span>
                  </div>
                  <div className="mt-auto flex items-center gap-1.5 border-t border-border pt-2.5">
                    <button
                      type="button"
                      onClick={() => void copyText(`url-${asset.id}`, asset.url)}
                      className="inline-flex h-7 flex-1 cursor-pointer items-center justify-center gap-1 rounded border border-border bg-background px-2 text-[11px] font-medium text-foreground hover:bg-accent"
                    >
                      {copiedId === `url-${asset.id}` ? (
                        <Check className="size-3 text-emerald-accent" />
                      ) : (
                        <Copy className="size-3" />
                      )}
                      <span>{copiedId === `url-${asset.id}` ? "Copied" : "Copy URL"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyText(`md-${asset.id}`, mdSnippet)}
                      className="inline-flex h-7 flex-1 cursor-pointer items-center justify-center gap-1 rounded border border-border bg-background px-2 text-[11px] font-medium text-foreground hover:bg-accent"
                    >
                      {copiedId === `md-${asset.id}` ? (
                        <Check className="size-3 text-emerald-accent" />
                      ) : (
                        <FileCode className="size-3" />
                      )}
                      <span>{copiedId === `md-${asset.id}` ? "Copied" : "Markdown"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(asset)}
                      title="Delete asset"
                      className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border bg-background text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
