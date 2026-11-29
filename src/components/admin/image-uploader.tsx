"use client";

import * as React from "react";
import { AlertCircle, CheckCircle2, ImagePlus, Loader2, Upload } from "lucide-react";
import type { CmsMediaAsset } from "@/lib/cms/types";
import { formatBytes } from "@/lib/cms/format";
import { cn } from "@/lib/utils";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

/**
 * Adapted from 21st.dev #27137 (File Upload by uvain)
 * Zero-gradient flat Light/Dark uploader with flicker-free drag-depth tracking,
 * file picker, and Ctrl+V clipboard screenshot paste -> POST /api/admin/media (Sharp -> WebP).
 */
export function ImageUploader({
  onUploaded,
  altAr = "",
  altEn = "",
  compact = false,
  enablePaste = true,
  label = "Drop image, click to browse, or press Ctrl+V to paste",
  className,
}: {
  onUploaded: (asset: CmsMediaAsset) => void;
  altAr?: string;
  altEn?: string;
  compact?: boolean;
  enablePaste?: boolean;
  label?: string;
  className?: string;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const dragDepthRef = React.useRef(0);
  const [dragging, setDragging] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [lastUploaded, setLastUploaded] = React.useState<CmsMediaAsset | null>(null);

  const uploadFile = React.useCallback(
    async (file: File) => {
      setError(null);
      if (!ALLOWED_TYPES.has(file.type)) {
        setError("Unsupported format. Use PNG, JPG, WebP, GIF, or AVIF.");
        return;
      }
      if (file.size > MAX_BYTES) {
        setError(`File exceeds 10 MB (${formatBytes(file.size)}).`);
        return;
      }

      setUploading(true);
      try {
        const form = new FormData();
        form.append("file", file);
        if (altAr.trim()) form.append("altAr", altAr.trim());
        if (altEn.trim()) form.append("altEn", altEn.trim());

        const res = await fetch("/api/admin/media", {
          method: "POST",
          body: form,
        });
        const data = (await res.json().catch(() => ({}))) as {
          asset?: CmsMediaAsset;
          error?: string;
        };
        if (!res.ok || !data.asset) {
          throw new Error(data.error || "Upload failed");
        }
        setLastUploaded(data.asset);
        onUploaded(data.asset);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setUploading(false);
      }
    },
    [altAr, altEn, onUploaded],
  );

  const handleFiles = React.useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      for (const f of list) {
        await uploadFile(f);
      }
    },
    [uploadFile],
  );

  const handlePaste = (e: React.ClipboardEvent) => {
    if (!enablePaste) return;
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void uploadFile(file);
          break;
        }
      }
    }
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current += 1;
    setDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragDepthRef.current = 0;
    setDragging(false);
    if (e.dataTransfer.files?.length) {
      void handleFiles(e.dataTransfer.files);
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onPaste={handlePaste}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragEnter={handleDragEnter}
        onDragOver={(e) => e.preventDefault()}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed text-center transition-colors outline-none focus-visible:border-primary",
          compact ? "gap-1.5 px-4 py-4" : "gap-2.5 px-6 py-8",
          dragging
            ? "border-primary bg-primary/8"
            : "border-border bg-surface-subtle hover:border-foreground/40 hover:bg-accent/50",
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
          multiple={!compact}
          className="sr-only"
          onChange={(e) => {
            if (e.target.files?.length) {
              void handleFiles(e.target.files);
              e.target.value = "";
            }
          }}
        />

        {uploading ? (
          <Loader2 className="size-5 animate-spin text-primary" />
        ) : compact ? (
          <ImagePlus className="size-5 text-primary" />
        ) : (
          <span className="flex size-10 items-center justify-center rounded-lg border border-border bg-card text-primary">
            <Upload className="size-5" />
          </span>
        )}

        <p className={cn("font-medium text-foreground", compact ? "text-xs" : "text-sm")}>
          {uploading ? "Optimizing to WebP..." : label}
        </p>
        <p className="font-mono text-[11px] text-muted-foreground">
          PNG, JPG, WebP, AVIF · Max 10 MB · Auto WebP (≤1600px)
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-card px-3 py-2 text-xs text-destructive">
          <AlertCircle className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {lastUploaded && !error && !compact && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-accent/40 bg-card px-3 py-2 text-xs text-foreground">
          <span className="flex items-center gap-2 truncate">
            <CheckCircle2 className="size-4 shrink-0 text-emerald-accent" />
            <span className="truncate font-mono">{lastUploaded.url}</span>
          </span>
          <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
            {lastUploaded.width && lastUploaded.height
              ? `${lastUploaded.width}×${lastUploaded.height} · `
              : ""}
            {formatBytes(lastUploaded.bytes)}
          </span>
        </div>
      )}
    </div>
  );
}
