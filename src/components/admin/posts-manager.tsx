"use client";

import * as React from "react";
import {
  Code2,
  Columns2,
  ExternalLink,
  Eye,
  FileCode,
  Heading2,
  Image as ImageIcon,
  List,
  Loader2,
  PenLine,
  Plus,
  Quote,
  Save,
  Table2,
  Trash2,
  X,
} from "lucide-react";
import { MarkdownRenderer } from "@/components/guides/markdown-renderer";
import { ImageUploader } from "@/components/admin/image-uploader";
import {
  POST_CATEGORY_LABELS,
  type CmsMediaAsset,
  type CmsPost,
  type PostCategory,
  type PostTrack,
  type PublishStatus,
} from "@/lib/cms/types";
import { formatCmsDate, slugifyText } from "@/lib/cms/format";
import { cn } from "@/lib/utils";

const DIAGRAM_KINDS: CmsPost["diagramKind"][] = [
  "whatsapp-flow",
  "system-architecture",
  "mobile-sync",
  "rag-pipeline",
  "rbac-shield",
  "n8n-webhooks",
];

interface PostFormState {
  id: string | null;
  slug: string;
  category: PostCategory;
  track: PostTrack;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  bodyAr: string;
  bodyEn: string;
  coverImageUrl: string;
  videoUrl: string;
  diagramKind: CmsPost["diagramKind"];
  readTimeAr: string;
  readTimeEn: string;
  authorAr: string;
  authorEn: string;
  keyTakeawaysArText: string;
  keyTakeawaysEnText: string;
  status: PublishStatus;
}

function emptyPostForm(): PostFormState {
  return {
    id: null,
    slug: "",
    category: "ai-bots",
    track: "business",
    titleAr: "",
    titleEn: "",
    descriptionAr: "",
    descriptionEn: "",
    bodyAr: "## المقدمة\n\nاكتب الشرح العملي هنا... يمكنك لصق أي صورة مباشرة بـ Ctrl+V أو رفعها من الشريط بالأعلى.\n",
    bodyEn: "## Overview\n\nWrite your technical guide here... Paste screenshots directly with Ctrl+V or upload via the toolbar.\n",
    coverImageUrl: "",
    videoUrl: "",
    diagramKind: "whatsapp-flow",
    readTimeAr: "5 دقائق قراءة",
    readTimeEn: "5 min read",
    authorAr: "فريق حلول أونلاين",
    authorEn: "7lol.online Engineering",
    keyTakeawaysArText: "",
    keyTakeawaysEnText: "",
    status: "published",
  };
}

function postToForm(post: CmsPost): PostFormState {
  return {
    id: post.id,
    slug: post.slug,
    category: post.category,
    track: post.track,
    titleAr: post.titleAr,
    titleEn: post.titleEn,
    descriptionAr: post.descriptionAr,
    descriptionEn: post.descriptionEn,
    bodyAr: post.bodyAr,
    bodyEn: post.bodyEn,
    coverImageUrl: post.coverImageUrl ?? "",
    videoUrl: post.videoUrl ?? "",
    diagramKind: post.diagramKind,
    readTimeAr: post.readTimeAr,
    readTimeEn: post.readTimeEn,
    authorAr: post.authorAr,
    authorEn: post.authorEn,
    keyTakeawaysArText: post.keyTakeawaysAr.join("\n"),
    keyTakeawaysEnText: post.keyTakeawaysEn.join("\n"),
    status: post.status,
  };
}

export function PostsManager({
  posts,
  media,
  onPostsChange,
  onMediaAdded,
}: {
  posts: CmsPost[];
  media: CmsMediaAsset[];
  onPostsChange: (next: CmsPost[]) => void;
  onMediaAdded: (asset: CmsMediaAsset) => void;
}) {
  const [editing, setEditing] = React.useState<PostFormState | null>(null);
  const [bodyLang, setBodyLang] = React.useState<"ar" | "en">("ar");
  const [editorMode, setEditorMode] = React.useState<"write" | "split" | "preview">("split");
  const [saving, setSaving] = React.useState(false);
  const [uploadingInline, setUploadingInline] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [showMediaPickerFor, setShowMediaPickerFor] = React.useState<"cover" | "inline" | null>(
    null,
  );
  const [showApiSnippet, setShowApiSnippet] = React.useState(false);

  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const inlineFileInputRef = React.useRef<HTMLInputElement>(null);

  const insertAtCursor = (snippet: string) => {
    if (!editing) return;
    const field = bodyLang === "ar" ? "bodyAr" : "bodyEn";
    const current = editing[field];
    const el = textareaRef.current;
    if (!el) {
      setEditing({ ...editing, [field]: `${current}${snippet}` });
      return;
    }
    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const updated = `${current.slice(0, start)}${snippet}${current.slice(end)}`;
    setEditing({ ...editing, [field]: updated });
    window.requestAnimationFrame(() => {
      el.focus();
      const pos = start + snippet.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const uploadAndInsertInlineImage = async (file: File) => {
    setUploadingInline(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/media", { method: "POST", body: form });
      const data = (await res.json().catch(() => ({}))) as {
        asset?: CmsMediaAsset;
        error?: string;
      };
      if (!res.ok || !data.asset) {
        throw new Error(data.error || "Image upload failed");
      }
      onMediaAdded(data.asset);
      const caption =
        bodyLang === "ar"
          ? data.asset.altAr || "توضيح معماري"
          : data.asset.altEn || "Architecture screenshot";
      insertAtCursor(`\n\n![${caption}](${data.asset.url})\n\n`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload image");
    } finally {
      setUploadingInline(false);
    }
  };

  const handleTextareaPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          void uploadAndInsertInlineImage(file);
          break;
        }
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);

    const payload = {
      slug: editing.slug.trim() || slugifyText(editing.titleEn) || `guide-${Date.now()}`,
      category: editing.category,
      track: editing.track,
      titleAr: editing.titleAr.trim(),
      titleEn: editing.titleEn.trim(),
      descriptionAr: editing.descriptionAr.trim(),
      descriptionEn: editing.descriptionEn.trim(),
      bodyAr: editing.bodyAr.trim(),
      bodyEn: editing.bodyEn.trim(),
      coverImageUrl: editing.coverImageUrl.trim() || null,
      videoUrl: editing.videoUrl.trim() || null,
      diagramKind: editing.diagramKind,
      readTimeAr: editing.readTimeAr.trim() || "5 دقائق قراءة",
      readTimeEn: editing.readTimeEn.trim() || "5 min read",
      authorAr: editing.authorAr.trim() || "فريق حلول أونلاين",
      authorEn: editing.authorEn.trim() || "7lol.online Engineering",
      keyTakeawaysAr: editing.keyTakeawaysArText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      keyTakeawaysEn: editing.keyTakeawaysEnText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      status: editing.status,
    };

    try {
      const url = editing.id ? `/api/admin/posts/${editing.id}` : "/api/admin/posts";
      const method = editing.id ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as { post?: CmsPost; error?: string };
      if (!res.ok || !data.post) {
        throw new Error(data.error || "Failed to save post");
      }
      if (editing.id) {
        onPostsChange(posts.map((p) => (p.id === data.post!.id ? data.post! : p)));
      } else {
        onPostsChange([data.post, ...posts]);
      }
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save post");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (post: CmsPost) => {
    const nextStatus: PublishStatus = post.status === "published" ? "draft" : "published";
    const res = await fetch(`/api/admin/posts/${post.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      const data = (await res.json()) as { post: CmsPost };
      onPostsChange(posts.map((p) => (p.id === post.id ? data.post : p)));
    }
  };

  const handleDelete = async (post: CmsPost) => {
    if (!window.confirm(`Delete post "${post.titleEn}"? This cannot be undone.`)) return;
    const res = await fetch(`/api/admin/posts/${post.id}`, { method: "DELETE" });
    if (res.ok) {
      onPostsChange(posts.filter((p) => p.id !== post.id));
    }
  };

  if (editing) {
    const activeBody = bodyLang === "ar" ? editing.bodyAr : editing.bodyEn;
    return (
      <form onSubmit={handleSave} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {editing.id ? "Edit Guide / Post" : "Create New Guide / Post"}
            </h2>
            <p className="text-xs text-muted-foreground">
              Bilingual Markdown with inline WebP uploads, cover image, and optional Reel/video embed.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setError(null);
              }}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3.5 text-xs font-medium text-foreground hover:bg-accent"
            >
              <X className="size-3.5" />
              <span>Cancel</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
              <span>{editing.id ? "Save Changes" : "Publish / Save"}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-destructive/40 bg-card px-4 py-2.5 text-xs text-destructive">
            {error}
          </div>
        )}

        {/* Titles & Slug */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Arabic Title (العنوان بالعربية)</label>
            <input
              type="text"
              dir="rtl"
              required
              value={editing.titleAr}
              onChange={(e) => setEditing({ ...editing, titleAr: e.target.value })}
              placeholder="مثال: كيف تبني بوت واتساب بالذكاء الاصطناعي..."
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">English Title</label>
            <input
              type="text"
              dir="ltr"
              required
              value={editing.titleEn}
              onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })}
              placeholder="e.g. How to Build an Egyptian Arabic WhatsApp AI Bot"
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:border-primary"
            />
          </div>
        </div>

        {/* Descriptions */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Arabic Summary (الملخص)</label>
            <textarea
              dir="rtl"
              rows={2}
              required
              value={editing.descriptionAr}
              onChange={(e) => setEditing({ ...editing, descriptionAr: e.target.value })}
              className="w-full rounded-lg border border-border bg-background p-3 text-sm text-foreground outline-none focus-visible:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">English Summary</label>
            <textarea
              dir="ltr"
              rows={2}
              required
              value={editing.descriptionEn}
              onChange={(e) => setEditing({ ...editing, descriptionEn: e.target.value })}
              className="w-full rounded-lg border border-border bg-background p-3 text-sm text-foreground outline-none focus-visible:border-primary"
            />
          </div>
        </div>

        {/* Taxonomy & Metadata */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1.5 lg:col-span-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-foreground">URL Slug</label>
              <button
                type="button"
                onClick={() =>
                  setEditing({ ...editing, slug: slugifyText(editing.titleEn) || editing.slug })
                }
                className="cursor-pointer font-mono text-[11px] text-primary hover:underline"
              >
                Auto from EN
              </button>
            </div>
            <input
              type="text"
              dir="ltr"
              required
              value={editing.slug}
              onChange={(e) => setEditing({ ...editing, slug: slugifyText(e.target.value) })}
              placeholder="whatsapp-ai-bot-guide"
              className="h-9 w-full rounded-lg border border-border bg-background px-3 font-mono text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Category</label>
            <select
              value={editing.category}
              onChange={(e) =>
                setEditing({ ...editing, category: e.target.value as PostCategory })
              }
              className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs text-foreground outline-none focus-visible:border-primary"
            >
              {Object.entries(POST_CATEGORY_LABELS).map(([id, labels]) => (
                <option key={id} value={id}>
                  {labels.en} ({labels.ar})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Audience Track</label>
            <select
              value={editing.track}
              onChange={(e) => setEditing({ ...editing, track: e.target.value as PostTrack })}
              className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs text-foreground outline-none focus-visible:border-primary"
            >
              <option value="business">Business Blueprint</option>
              <option value="engineering">Engineering Deep Dive</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Status</label>
            <select
              value={editing.status}
              onChange={(e) => setEditing({ ...editing, status: e.target.value as PublishStatus })}
              className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs text-foreground outline-none focus-visible:border-primary"
            >
              <option value="published">Published (Live)</option>
              <option value="draft">Draft (Hidden)</option>
            </select>
          </div>
        </div>

        {/* Cover Image + Video/Reel URL */}
        <div className="grid gap-4 rounded-xl border border-border bg-card p-4 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-foreground">
                Cover Image (Overrides SVG Diagram)
              </label>
              <div className="flex items-center gap-2">
                {media.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      setShowMediaPickerFor(showMediaPickerFor === "cover" ? null : "cover")
                    }
                    className="cursor-pointer font-mono text-[11px] text-primary hover:underline"
                  >
                    Pick from Library ({media.length})
                  </button>
                )}
                {editing.coverImageUrl && (
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, coverImageUrl: "" })}
                    className="cursor-pointer font-mono text-[11px] text-destructive hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>

            {editing.coverImageUrl ? (
              <div className="overflow-hidden rounded-lg border border-border bg-surface-subtle">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={editing.coverImageUrl}
                  alt="Cover preview"
                  className="h-36 w-full object-cover"
                />
                <div className="border-t border-border px-3 py-1.5 font-mono text-[11px] text-muted-foreground truncate">
                  {editing.coverImageUrl}
                </div>
              </div>
            ) : (
              <ImageUploader
                compact
                label="Upload Cover Image (or Paste Ctrl+V)"
                onUploaded={(asset) => {
                  onMediaAdded(asset);
                  setEditing({ ...editing, coverImageUrl: asset.url });
                }}
              />
            )}

            {showMediaPickerFor === "cover" && (
              <div className="grid max-h-40 grid-cols-4 gap-2 overflow-y-auto rounded-lg border border-border bg-background p-2">
                {media.map((asset) => (
                  <button
                    key={asset.id}
                    type="button"
                    onClick={() => {
                      setEditing({ ...editing, coverImageUrl: asset.url });
                      setShowMediaPickerFor(null);
                    }}
                    className="h-16 cursor-pointer overflow-hidden rounded border border-border hover:border-primary"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={asset.url}
                      alt={asset.originalName}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-foreground">
                Companion Video / Reel URL (Optional)
              </label>
              <input
                type="text"
                dir="ltr"
                value={editing.videoUrl}
                onChange={(e) => setEditing({ ...editing, videoUrl: e.target.value })}
                placeholder="https://youtube.com/shorts/... or https://.../reel.mp4"
                className="h-9 w-full rounded-lg border border-border bg-background px-3 font-mono text-xs text-foreground outline-none focus-visible:border-primary"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-muted-foreground">
                  Fallback Diagram
                </label>
                <select
                  value={editing.diagramKind}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      diagramKind: e.target.value as CmsPost["diagramKind"],
                    })
                  }
                  className="h-9 w-full rounded-lg border border-border bg-background px-2 font-mono text-[11px] text-foreground outline-none focus-visible:border-primary"
                >
                  {DIAGRAM_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-muted-foreground">
                  Read Time AR
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={editing.readTimeAr}
                  onChange={(e) => setEditing({ ...editing, readTimeAr: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs text-foreground outline-none focus-visible:border-primary"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-medium text-muted-foreground">
                  Read Time EN
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={editing.readTimeEn}
                  onChange={(e) => setEditing({ ...editing, readTimeEn: e.target.value })}
                  className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs text-foreground outline-none focus-visible:border-primary"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Key Takeaways */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">
              Key Takeaways AR (One bullet per line)
            </label>
            <textarea
              dir="rtl"
              rows={3}
              value={editing.keyTakeawaysArText}
              onChange={(e) => setEditing({ ...editing, keyTakeawaysArText: e.target.value })}
              placeholder={"النقطة الأولى...\nالنقطة الثانية..."}
              className="w-full rounded-lg border border-border bg-background p-3 text-xs leading-relaxed text-foreground outline-none focus-visible:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">
              Key Takeaways EN (One bullet per line)
            </label>
            <textarea
              dir="ltr"
              rows={3}
              value={editing.keyTakeawaysEnText}
              onChange={(e) => setEditing({ ...editing, keyTakeawaysEnText: e.target.value })}
              placeholder={"First key takeaway...\nSecond key takeaway..."}
              className="w-full rounded-lg border border-border bg-background p-3 text-xs leading-relaxed text-foreground outline-none focus-visible:border-primary"
            />
          </div>
        </div>

        {/* Bilingual Markdown Body Editor + Live Preview */}
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-subtle px-3 py-2">
            {/* Language switch */}
            <div className="flex items-center gap-1 rounded-md border border-border bg-background p-0.5">
              <button
                type="button"
                onClick={() => setBodyLang("ar")}
                className={cn(
                  "cursor-pointer rounded px-2.5 py-1 text-xs font-medium",
                  bodyLang === "ar"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                العربية (RTL)
              </button>
              <button
                type="button"
                onClick={() => setBodyLang("en")}
                className={cn(
                  "cursor-pointer rounded px-2.5 py-1 text-xs font-medium",
                  bodyLang === "en"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                English (LTR)
              </button>
            </div>

            {/* Markdown + Image Insert Toolbar */}
            <div className="flex flex-wrap items-center gap-1">
              <input
                ref={inlineFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/avif"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    void uploadAndInsertInlineImage(file);
                    e.target.value = "";
                  }
                }}
              />
              <button
                type="button"
                disabled={uploadingInline}
                onClick={() => inlineFileInputRef.current?.click()}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-primary/40 bg-background px-2 text-[11px] font-medium text-primary hover:bg-accent"
                title="Upload image & insert into Markdown"
              >
                {uploadingInline ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <ImageIcon className="size-3.5" />
                )}
                <span>Upload Image</span>
              </button>
              {media.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setShowMediaPickerFor(showMediaPickerFor === "inline" ? null : "inline")
                  }
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded border border-border bg-background px-2 text-[11px] text-foreground hover:bg-accent"
                >
                  <span>Library</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => insertAtCursor("\n\n## Section Heading\n\n")}
                title="Insert H2 Heading"
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border bg-background text-muted-foreground hover:text-foreground"
              >
                <Heading2 className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor("\n\n```ts\n// code example\n```\n\n")}
                title="Insert Code Block"
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border bg-background text-muted-foreground hover:text-foreground"
              >
                <Code2 className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor("\n\n> Pro tip or engineering callout...\n\n")}
                title="Insert Callout"
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border bg-background text-muted-foreground hover:text-foreground"
              >
                <Quote className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => insertAtCursor("\n- Item 1\n- Item 2\n")}
                title="Insert Bullet List"
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border bg-background text-muted-foreground hover:text-foreground"
              >
                <List className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  insertAtCursor(
                    "\n\n| Feature | Custom System | Spreadsheet |\n| --- | --- | --- |\n| Speed | Real-time | Manual |\n\n",
                  )
                }
                title="Insert Table"
                className="inline-flex size-7 cursor-pointer items-center justify-center rounded border border-border bg-background text-muted-foreground hover:text-foreground"
              >
                <Table2 className="size-3.5" />
              </button>
            </div>

            {/* Write / Split / Preview Switch */}
            <div className="flex items-center gap-1 rounded-md border border-border bg-background p-0.5">
              {(
                [
                  { id: "write", icon: PenLine, label: "Write" },
                  { id: "split", icon: Columns2, label: "Split" },
                  { id: "preview", icon: Eye, label: "Preview" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setEditorMode(m.id)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[11px] font-medium",
                    editorMode === m.id
                      ? "bg-muted text-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <m.icon className="size-3" />
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {showMediaPickerFor === "inline" && (
            <div className="flex gap-2 overflow-x-auto border-b border-border bg-background p-2.5">
              {media.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    const caption =
                      bodyLang === "ar"
                        ? asset.altAr || asset.originalName
                        : asset.altEn || asset.originalName;
                    insertAtCursor(`\n\n![${caption}](${asset.url})\n\n`);
                    setShowMediaPickerFor(null);
                  }}
                  className="group relative h-16 w-24 shrink-0 cursor-pointer overflow-hidden rounded border border-border hover:border-primary"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={asset.url}
                    alt={asset.originalName}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <div
            className={cn(
              "grid",
              editorMode === "split" ? "lg:grid-cols-2 lg:divide-x lg:divide-border" : "grid-cols-1",
            )}
          >
            {editorMode !== "preview" && (
              <div className="flex flex-col">
                <textarea
                  ref={textareaRef}
                  dir={bodyLang === "ar" ? "rtl" : "ltr"}
                  rows={18}
                  value={activeBody}
                  onPaste={handleTextareaPaste}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      [bodyLang === "ar" ? "bodyAr" : "bodyEn"]: e.target.value,
                    })
                  }
                  placeholder={
                    bodyLang === "ar"
                      ? "اكتب بصيغة Markdown — يمكنك لصق صورة مباشرة بـ Ctrl+V..."
                      : "Write Markdown — paste screenshots directly with Ctrl+V..."
                  }
                  className="min-h-[380px] w-full flex-1 resize-y bg-background p-4 font-mono text-xs leading-6 text-foreground outline-none"
                />
                <div className="border-t border-border bg-surface-subtle px-3 py-1.5 font-mono text-[11px] text-muted-foreground">
                  Tip: Press Ctrl+V inside the editor to auto-upload a screenshot as WebP & insert it.
                </div>
              </div>
            )}

            {editorMode !== "write" && (
              <div className="max-h-[480px] overflow-y-auto bg-background p-5">
                <MarkdownRenderer
                  content={activeBody}
                  dir={bodyLang === "ar" ? "rtl" : "ltr"}
                />
              </div>
            )}
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Guides & Posts ({posts.length})</h2>
          <p className="text-xs text-muted-foreground">
            Publish bilingual articles with screenshots, diagrams, code snippets, and companion Reels.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowApiSnippet((v) => !v)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-accent"
          >
            <FileCode className="size-3.5" />
            <span>n8n / API Publish</span>
          </button>
          <button
            type="button"
            onClick={() => setEditing(emptyPostForm())}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <Plus className="size-4" />
            <span>New Guide / Post</span>
          </button>
        </div>
      </div>

      {showApiSnippet && (
        <div dir="ltr" className="rounded-xl border border-border bg-surface-subtle p-4 space-y-2">
          <p className="font-mono text-xs font-semibold text-foreground">
            Automated Publishing Endpoint (n8n / Content Studio)
          </p>
          <p className="text-xs text-muted-foreground">
            Set <code className="font-mono text-foreground">ADMIN_API_KEY</code> in <code className="font-mono text-foreground">.env</code>. Upload WebP images via <code className="font-mono text-foreground">POST /api/admin/media</code>, upsert posts via <code className="font-mono text-foreground">PUT /api/admin/posts</code>, or update/delete any post by slug via <code className="font-mono text-foreground">PATCH / DELETE /api/admin/posts/&lt;slug&gt;</code>:
          </p>
          <pre className="overflow-x-auto rounded-lg border border-border bg-background p-3 font-mono text-[11px] leading-5 text-foreground">
{`# 1. Idempotent Create or Update by slug (PUT)
curl -X PUT https://7lol.online/api/admin/posts \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: YOUR_ADMIN_API_KEY" \\
  -d '{
    "slug": "ai-whatsapp-order-automation",
    "category": "ai-bots",
    "track": "business",
    "titleAr": "أتمتة طلبات واتساب بالذكاء الاصطناعي",
    "titleEn": "Automating WhatsApp Orders with AI",
    "descriptionAr": "شرح عملي خطوة بخطوة...",
    "descriptionEn": "Step-by-step production blueprint...",
    "bodyAr": "## الخطوات\\n\\n![المعمارية](/api/uploads/2026/11/example.webp)",
    "bodyEn": "## Architecture\\n\\n![Diagram](/api/uploads/2026/11/example.webp)",
    "coverImageUrl": "/api/uploads/2026/11/example.webp",
    "status": "published"
  }'

# 2. Partial Update by slug (PATCH)
curl -X PATCH https://7lol.online/api/admin/posts/ai-whatsapp-order-automation \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: YOUR_ADMIN_API_KEY" \\
  -d '{"status": "draft"}'`}
          </pre>
        </div>
      )}

      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {posts.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No posts yet. Click &ldquo;New Guide / Post&rdquo; to publish your first article.
          </div>
        ) : (
          posts.map((post) => (
            <div
              key={post.id}
              className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                {post.coverImageUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={post.coverImageUrl}
                    alt={post.titleEn}
                    className="size-14 shrink-0 rounded-lg border border-border object-cover"
                  />
                ) : (
                  <div className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle font-mono text-[10px] text-muted-foreground">
                    SVG
                  </div>
                )}

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase",
                        post.status === "published"
                          ? "border-emerald-accent/40 bg-background text-emerald-accent"
                          : "border-border bg-muted text-muted-foreground",
                      )}
                    >
                      {post.status}
                    </span>
                    <span className="rounded border border-border bg-muted px-2 py-0.5 text-[11px] text-primary">
                      {POST_CATEGORY_LABELS[post.category]?.en ?? post.category}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {formatCmsDate(post.publishedAt, "en")}
                    </span>
                  </div>
                  <p className="truncate text-sm font-semibold text-foreground">{post.titleEn}</p>
                  <p dir="rtl" className="truncate text-xs text-muted-foreground">
                    {post.titleAr}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleToggleStatus(post)}
                  className="inline-flex h-8 cursor-pointer items-center rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-accent"
                >
                  {post.status === "published" ? "Unpublish" : "Publish"}
                </button>
                {post.status === "published" && (
                  <a
                    href={`/guides/${post.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex size-8 items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
                    title="Open live guide"
                  >
                    <ExternalLink className="size-3.5" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setEditing(postToForm(post))}
                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-accent"
                >
                  <PenLine className="size-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(post)}
                  className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:border-destructive/40 hover:text-destructive"
                  title="Delete post"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
