"use client";

import * as React from "react";
import { Loader2, PenLine, Plus, Save, Trash2, X } from "lucide-react";
import { ImageUploader } from "@/components/admin/image-uploader";
import type { PillarId } from "@/data/site-content";
import type { CmsMediaAsset, CmsSolution, PublishStatus } from "@/lib/cms/types";
import { slugifyText } from "@/lib/cms/format";
import { cn } from "@/lib/utils";

const PILLARS: { id: PillarId; label: string }[] = [
  { id: "websites", label: "01 Websites & Stores" },
  { id: "mobile", label: "02 Mobile Apps" },
  { id: "systems", label: "03 Business Systems" },
  { id: "bots", label: "04 AI Bots & Automation" },
  { id: "deeptech", label: "05 Deep Tech & AI" },
];

interface SolutionFormState {
  id: string | null;
  slug: string;
  pillar: PillarId;
  badgeAr: string;
  badgeEn: string;
  titleAr: string;
  titleEn: string;
  summaryAr: string;
  summaryEn: string;
  architectureAr: string;
  architectureEn: string;
  coverImageUrl: string;
  galleryUrls: string[];
  outcomesArText: string;
  outcomesEnText: string;
  stackText: string;
  metrics: { labelAr: string; labelEn: string; value: string }[];
  previewUrl: string;
  previewType: "web" | "mobile" | "bot" | "ai";
  status: PublishStatus;
  sortOrder: number;
}

function emptySolutionForm(count: number): SolutionFormState {
  return {
    id: null,
    slug: "",
    pillar: "systems",
    badgeAr: "نظام مخصص",
    badgeEn: "Custom System",
    titleAr: "",
    titleEn: "",
    summaryAr: "",
    summaryEn: "",
    architectureAr: "",
    architectureEn: "",
    coverImageUrl: "",
    galleryUrls: [],
    outcomesArText: "",
    outcomesEnText: "",
    stackText: "Next.js, PostgreSQL, TypeScript",
    metrics: [{ labelAr: "سرعة الأداء", labelEn: "Performance", value: "< 1.5s" }],
    previewUrl: "",
    previewType: "web",
    status: "published",
    sortOrder: count + 1,
  };
}

function solutionToForm(sol: CmsSolution): SolutionFormState {
  return {
    id: sol.id,
    slug: sol.slug,
    pillar: sol.pillar,
    badgeAr: sol.badgeAr,
    badgeEn: sol.badgeEn,
    titleAr: sol.titleAr,
    titleEn: sol.titleEn,
    summaryAr: sol.summaryAr,
    summaryEn: sol.summaryEn,
    architectureAr: sol.architectureAr,
    architectureEn: sol.architectureEn,
    coverImageUrl: sol.coverImageUrl ?? "",
    galleryUrls: [...sol.galleryUrls],
    outcomesArText: sol.outcomesAr.join("\n"),
    outcomesEnText: sol.outcomesEn.join("\n"),
    stackText: sol.stack.join(", "),
    metrics: sol.metrics.length > 0 ? sol.metrics.map((m) => ({ ...m })) : [],
    previewUrl: sol.previewUrl ?? "",
    previewType: sol.previewType,
    status: sol.status,
    sortOrder: sol.sortOrder,
  };
}

export function SolutionsManager({
  solutions,
  media,
  onSolutionsChange,
  onMediaAdded,
}: {
  solutions: CmsSolution[];
  media: CmsMediaAsset[];
  onSolutionsChange: (next: CmsSolution[]) => void;
  onMediaAdded: (asset: CmsMediaAsset) => void;
}) {
  const [editing, setEditing] = React.useState<SolutionFormState | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = React.useState<"cover" | "gallery" | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);

    const payload = {
      slug: editing.slug.trim() || slugifyText(editing.titleEn) || `solution-${Date.now()}`,
      pillar: editing.pillar,
      badgeAr: editing.badgeAr.trim(),
      badgeEn: editing.badgeEn.trim(),
      titleAr: editing.titleAr.trim(),
      titleEn: editing.titleEn.trim(),
      summaryAr: editing.summaryAr.trim(),
      summaryEn: editing.summaryEn.trim(),
      architectureAr: editing.architectureAr.trim(),
      architectureEn: editing.architectureEn.trim(),
      coverImageUrl: editing.coverImageUrl.trim() || null,
      galleryUrls: editing.galleryUrls,
      outcomesAr: editing.outcomesArText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      outcomesEn: editing.outcomesEnText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      stack: editing.stackText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      metrics: editing.metrics.filter((m) => m.value.trim() && (m.labelEn.trim() || m.labelAr.trim())),
      previewUrl: editing.previewUrl.trim() || null,
      previewType: editing.previewType,
      status: editing.status,
      sortOrder: Number(editing.sortOrder) || 0,
    };

    try {
      const url = editing.id ? `/api/admin/solutions/${editing.id}` : "/api/admin/solutions";
      const method = editing.id ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        solution?: CmsSolution;
        error?: string;
      };
      if (!res.ok || !data.solution) {
        throw new Error(data.error || "Failed to save solution");
      }
      if (editing.id) {
        onSolutionsChange(solutions.map((s) => (s.id === data.solution!.id ? data.solution! : s)));
      } else {
        onSolutionsChange([...solutions, data.solution].sort((a, b) => a.sortOrder - b.sortOrder));
      }
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save solution");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (sol: CmsSolution) => {
    if (!window.confirm(`Delete solution "${sol.titleEn}"?`)) return;
    const res = await fetch(`/api/admin/solutions/${sol.id}`, { method: "DELETE" });
    if (res.ok) {
      onSolutionsChange(solutions.filter((s) => s.id !== sol.id));
    }
  };

  if (editing) {
    return (
      <form onSubmit={handleSave} className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {editing.id ? "Edit Portfolio Solution" : "Add Portfolio Solution"}
            </h2>
            <p className="text-xs text-muted-foreground">
              Showcase a white-label case study with screenshots, outcomes, stack, and KPI metrics.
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
              <span>Save Solution</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-lg border border-destructive/40 bg-card px-4 py-2.5 text-xs text-destructive">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5 lg:col-span-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-foreground">Slug</label>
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
              className="h-9 w-full rounded-lg border border-border bg-background px-3 font-mono text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Pillar</label>
            <select
              value={editing.pillar}
              onChange={(e) => setEditing({ ...editing, pillar: e.target.value as PillarId })}
              className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs text-foreground outline-none focus-visible:border-primary"
            >
              {PILLARS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-foreground">Status</label>
              <select
                value={editing.status}
                onChange={(e) =>
                  setEditing({ ...editing, status: e.target.value as PublishStatus })
                }
                className="h-9 w-full rounded-lg border border-border bg-background px-2 text-xs text-foreground outline-none focus-visible:border-primary"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-foreground">Order</label>
              <input
                type="number"
                value={editing.sortOrder}
                onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                className="h-9 w-full rounded-lg border border-border bg-background px-2.5 font-mono text-xs text-foreground outline-none focus-visible:border-primary"
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Badge AR</label>
            <input
              type="text"
              dir="rtl"
              required
              value={editing.badgeAr}
              onChange={(e) => setEditing({ ...editing, badgeAr: e.target.value })}
              className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Badge EN</label>
            <input
              type="text"
              dir="ltr"
              required
              value={editing.badgeEn}
              onChange={(e) => setEditing({ ...editing, badgeEn: e.target.value })}
              className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Title AR</label>
            <input
              type="text"
              dir="rtl"
              required
              value={editing.titleAr}
              onChange={(e) => setEditing({ ...editing, titleAr: e.target.value })}
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Title EN</label>
            <input
              type="text"
              dir="ltr"
              required
              value={editing.titleEn}
              onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })}
              className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:border-primary"
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Summary AR</label>
            <textarea
              dir="rtl"
              rows={2}
              required
              value={editing.summaryAr}
              onChange={(e) => setEditing({ ...editing, summaryAr: e.target.value })}
              className="w-full rounded-lg border border-border bg-background p-3 text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Summary EN</label>
            <textarea
              dir="ltr"
              rows={2}
              required
              value={editing.summaryEn}
              onChange={(e) => setEditing({ ...editing, summaryEn: e.target.value })}
              className="w-full rounded-lg border border-border bg-background p-3 text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Architecture Note AR</label>
            <textarea
              dir="rtl"
              rows={2}
              required
              value={editing.architectureAr}
              onChange={(e) => setEditing({ ...editing, architectureAr: e.target.value })}
              className="w-full rounded-lg border border-border bg-background p-3 text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">Architecture Note EN</label>
            <textarea
              dir="ltr"
              rows={2}
              required
              value={editing.architectureEn}
              onChange={(e) => setEditing({ ...editing, architectureEn: e.target.value })}
              className="w-full rounded-lg border border-border bg-background p-3 text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </div>
        </div>

        {/* Cover & Gallery Screenshots */}
        <div className="grid gap-4 rounded-xl border border-border bg-card p-4 lg:grid-cols-2">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">Cover Screenshot</span>
              <div className="flex items-center gap-2">
                {media.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setPickerTarget(pickerTarget === "cover" ? null : "cover")}
                    className="cursor-pointer font-mono text-[11px] text-primary hover:underline"
                  >
                    Library
                  </button>
                )}
                {editing.coverImageUrl && (
                  <button
                    type="button"
                    onClick={() => setEditing({ ...editing, coverImageUrl: "" })}
                    className="cursor-pointer font-mono text-[11px] text-destructive hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
            {editing.coverImageUrl ? (
              <div className="overflow-hidden rounded-lg border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={editing.coverImageUrl}
                  alt="Solution cover"
                  className="h-36 w-full object-cover"
                />
              </div>
            ) : (
              <ImageUploader
                compact
                label="Upload Cover Screenshot"
                onUploaded={(asset) => {
                  onMediaAdded(asset);
                  setEditing({ ...editing, coverImageUrl: asset.url });
                }}
              />
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                Gallery Screenshots ({editing.galleryUrls.length})
              </span>
              {media.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPickerTarget(pickerTarget === "gallery" ? null : "gallery")}
                  className="cursor-pointer font-mono text-[11px] text-primary hover:underline"
                >
                  Add from Library
                </button>
              )}
            </div>
            <ImageUploader
              compact
              label="Upload Extra Screenshot to Gallery"
              onUploaded={(asset) => {
                onMediaAdded(asset);
                setEditing({
                  ...editing,
                  galleryUrls: [...editing.galleryUrls, asset.url],
                });
              }}
            />
            {editing.galleryUrls.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {editing.galleryUrls.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    className="relative h-14 w-20 overflow-hidden rounded border border-border"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          galleryUrls: editing.galleryUrls.filter((_, i) => i !== idx),
                        })
                      }
                      className="absolute end-0.5 top-0.5 flex size-5 cursor-pointer items-center justify-center rounded bg-background/90 text-destructive"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {pickerTarget && (
            <div className="col-span-full grid max-h-36 grid-cols-5 gap-2 overflow-y-auto rounded-lg border border-border bg-background p-2">
              {media.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    if (pickerTarget === "cover") {
                      setEditing({ ...editing, coverImageUrl: asset.url });
                    } else {
                      setEditing({
                        ...editing,
                        galleryUrls: [...editing.galleryUrls, asset.url],
                      });
                    }
                    setPickerTarget(null);
                  }}
                  className="h-14 cursor-pointer overflow-hidden rounded border border-border hover:border-primary"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={asset.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Outcomes, Stack & Metrics */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">
              Outcomes AR (One per line)
            </label>
            <textarea
              dir="rtl"
              rows={3}
              value={editing.outcomesArText}
              onChange={(e) => setEditing({ ...editing, outcomesArText: e.target.value })}
              className="w-full rounded-lg border border-border bg-background p-3 text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">
              Outcomes EN (One per line)
            </label>
            <textarea
              dir="ltr"
              rows={3}
              value={editing.outcomesEnText}
              onChange={(e) => setEditing({ ...editing, outcomesEnText: e.target.value })}
              className="w-full rounded-lg border border-border bg-background p-3 text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">
              Tech Stack (Comma-separated)
            </label>
            <input
              type="text"
              dir="ltr"
              value={editing.stackText}
              onChange={(e) => setEditing({ ...editing, stackText: e.target.value })}
              className="h-9 w-full rounded-lg border border-border bg-background px-3 font-mono text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-foreground">
              Live Demo URL (Optional)
            </label>
            <input
              type="url"
              dir="ltr"
              value={editing.previewUrl}
              onChange={(e) => setEditing({ ...editing, previewUrl: e.target.value })}
              placeholder="https://demo.7lol.online/..."
              className="h-9 w-full rounded-lg border border-border bg-background px-3 font-mono text-xs text-foreground outline-none focus-visible:border-primary"
            />
          </div>
        </div>

        {/* KPI Metrics */}
        <div className="space-y-2 rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-foreground">KPI Metrics</span>
            <button
              type="button"
              onClick={() =>
                setEditing({
                  ...editing,
                  metrics: [...editing.metrics, { labelAr: "", labelEn: "", value: "" }],
                })
              }
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-border bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:bg-accent"
            >
              <Plus className="size-3" />
              <span>Add Metric</span>
            </button>
          </div>
          {editing.metrics.map((m, idx) => (
            <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_120px_32px]">
              <input
                type="text"
                dir="rtl"
                placeholder="التسمية بالعربي"
                value={m.labelAr}
                onChange={(e) => {
                  const next = [...editing.metrics];
                  next[idx] = { ...m, labelAr: e.target.value };
                  setEditing({ ...editing, metrics: next });
                }}
                className="h-8 rounded border border-border bg-background px-2.5 text-xs text-foreground outline-none focus-visible:border-primary"
              />
              <input
                type="text"
                dir="ltr"
                placeholder="English Label"
                value={m.labelEn}
                onChange={(e) => {
                  const next = [...editing.metrics];
                  next[idx] = { ...m, labelEn: e.target.value };
                  setEditing({ ...editing, metrics: next });
                }}
                className="h-8 rounded border border-border bg-background px-2.5 text-xs text-foreground outline-none focus-visible:border-primary"
              />
              <input
                type="text"
                dir="ltr"
                placeholder="99.9%"
                value={m.value}
                onChange={(e) => {
                  const next = [...editing.metrics];
                  next[idx] = { ...m, value: e.target.value };
                  setEditing({ ...editing, metrics: next });
                }}
                className="h-8 rounded border border-border bg-background px-2.5 font-mono text-xs text-foreground outline-none focus-visible:border-primary"
              />
              <button
                type="button"
                onClick={() =>
                  setEditing({
                    ...editing,
                    metrics: editing.metrics.filter((_, i) => i !== idx),
                  })
                }
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded border border-border bg-background text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Portfolio Solutions ({solutions.length})
          </h2>
          <p className="text-xs text-muted-foreground">
            Manage white-label case studies, screenshots, architecture blocks, and stack tags on /solutions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setEditing(emptySolutionForm(solutions.length))}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="size-4" />
          <span>Add Solution</span>
        </button>
      </div>

      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {solutions.map((sol) => (
          <div
            key={sol.id}
            className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              {sol.coverImageUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={sol.coverImageUrl}
                  alt={sol.titleEn}
                  className="size-14 shrink-0 rounded-lg border border-border object-cover"
                />
              ) : (
                <div className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-subtle font-mono text-[10px] text-muted-foreground uppercase">
                  {sol.pillar}
                </div>
              )}

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase",
                      sol.status === "published"
                        ? "border-emerald-accent/40 bg-background text-emerald-accent"
                        : "border-border bg-muted text-muted-foreground",
                    )}
                  >
                    {sol.status}
                  </span>
                  <span className="rounded border border-border bg-muted px-2 py-0.5 text-[11px] text-primary">
                    {sol.badgeEn}
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">
                    #{sol.sortOrder}
                  </span>
                </div>
                <p className="truncate text-sm font-semibold text-foreground">{sol.titleEn}</p>
                <p dir="rtl" className="truncate text-xs text-muted-foreground">
                  {sol.titleAr}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setEditing(solutionToForm(sol))}
                className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-accent"
              >
                <PenLine className="size-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => void handleDelete(sol)}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:border-destructive/40 hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
