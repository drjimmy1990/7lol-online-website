"use client";

import * as React from "react";
import Link from "next/link";
import {
  BookOpen,
  Database,
  ExternalLink,
  Image as ImageIcon,
  Inbox,
  Layers,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
} from "lucide-react";
import { PostsManager } from "@/components/admin/posts-manager";
import { SolutionsManager } from "@/components/admin/solutions-manager";
import { MediaLibrary } from "@/components/admin/media-library";
import { LeadsInbox } from "@/components/admin/leads-inbox";
import type { CmsLead, CmsMediaAsset, CmsPost, CmsSolution } from "@/lib/cms/types";
import { cn } from "@/lib/utils";

type AdminTab = "posts" | "solutions" | "media" | "leads";

export function AdminDashboard({
  initialAuthenticated,
  storageDriver,
  usingDefaultPassword,
}: {
  initialAuthenticated: boolean;
  storageDriver: "postgresql" | "local-json";
  usingDefaultPassword: boolean;
}) {
  const [authenticated, setAuthenticated] = React.useState(initialAuthenticated);
  const [password, setPassword] = React.useState("");
  const [authError, setAuthError] = React.useState<string | null>(null);
  const [loggingIn, setLoggingIn] = React.useState(false);

  const [tab, setTab] = React.useState<AdminTab>("posts");
  const [loadingData, setLoadingData] = React.useState(false);
  const [posts, setPosts] = React.useState<CmsPost[]>([]);
  const [solutions, setSolutions] = React.useState<CmsSolution[]>([]);
  const [media, setMedia] = React.useState<CmsMediaAsset[]>([]);
  const [leads, setLeads] = React.useState<CmsLead[]>([]);

  const loadAll = React.useCallback(async () => {
    setLoadingData(true);
    try {
      const [pRes, sRes, mRes, lRes] = await Promise.all([
        fetch("/api/admin/posts"),
        fetch("/api/admin/solutions"),
        fetch("/api/admin/media"),
        fetch("/api/admin/leads"),
      ]);
      if (pRes.status === 401) {
        setAuthenticated(false);
        return;
      }
      const [pData, sData, mData, lData] = (await Promise.all([
        pRes.json(),
        sRes.json(),
        mRes.json(),
        lRes.json(),
      ])) as [
        { posts?: CmsPost[] },
        { solutions?: CmsSolution[] },
        { media?: CmsMediaAsset[] },
        { leads?: CmsLead[] },
      ];
      setPosts(pData.posts ?? []);
      setSolutions(sData.solutions ?? []);
      setMedia(mData.media ?? []);
      setLeads(lData.leads ?? []);
    } finally {
      setLoadingData(false);
    }
  }, []);

  React.useEffect(() => {
    if (!authenticated) return;
    let active = true;
    Promise.all([
      fetch("/api/admin/posts"),
      fetch("/api/admin/solutions"),
      fetch("/api/admin/media"),
      fetch("/api/admin/leads"),
    ])
      .then(async ([pRes, sRes, mRes, lRes]) => {
        if (!active) return;
        if (pRes.status === 401) {
          setAuthenticated(false);
          return;
        }
        const [pData, sData, mData, lData] = (await Promise.all([
          pRes.json(),
          sRes.json(),
          mRes.json(),
          lRes.json(),
        ])) as [
          { posts?: CmsPost[] },
          { solutions?: CmsSolution[] },
          { media?: CmsMediaAsset[] },
          { leads?: CmsLead[] },
        ];
        if (!active) return;
        setPosts(pData.posts ?? []);
        setSolutions(sData.solutions ?? []);
        setMedia(mData.media ?? []);
        setLeads(lData.leads ?? []);
      })
      .catch(() => {
        // ignore
      });
    return () => {
      active = false;
    };
  }, [authenticated]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Invalid password");
      }
      setPassword("");
      setAuthenticated(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    setAuthenticated(false);
    setPosts([]);
    setSolutions([]);
    setMedia([]);
    setLeads([]);
  };

  if (!authenticated) {
    return (
      <section dir="ltr" className="w-full bg-background py-20 text-foreground">
        <div className="mx-auto max-w-md px-6">
          <div className="rounded-2xl border border-border bg-card p-7 space-y-5">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-lg border border-border bg-surface-subtle text-primary">
                <Lock className="size-5" />
              </span>
              <div>
                <h1 className="text-lg font-semibold text-foreground">7lol.online CMS</h1>
                <p className="text-xs text-muted-foreground">
                  Private studio workspace — sign in to manage guides, solutions, media, and leads.
                </p>
              </div>
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="admin-password" className="block text-xs font-medium text-foreground">
                  Admin Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter studio admin password"
                  className="h-10 w-full rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none focus-visible:border-primary"
                />
              </div>

              {authError && (
                <p className="rounded-lg border border-destructive/40 bg-background px-3 py-2 text-xs text-destructive">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={loggingIn}
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
              >
                {loggingIn && <Loader2 className="size-4 animate-spin" />}
                <span>Sign In to CMS</span>
              </button>
            </form>

            {usingDefaultPassword && (
              <div className="rounded-lg border border-border bg-surface-subtle p-3 text-[11px] leading-relaxed text-muted-foreground">
                <strong className="text-foreground">Local Dev Mode:</strong>{" "}
                <code className="font-mono text-foreground">ADMIN_PASSWORD</code> is not set in{" "}
                <code className="font-mono text-foreground">.env</code>. Default local password is{" "}
                <code className="font-mono text-foreground">7lol-admin-2026</code>. Set a strong
                password before deploying.
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  const newLeadsCount = leads.filter((l) => l.status === "new").length;

  const tabs: { id: AdminTab; label: string; count: number; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: "posts", label: "Posts & Guides", count: posts.length, icon: BookOpen },
    { id: "solutions", label: "Solutions", count: solutions.length, icon: Layers },
    { id: "media", label: "Media Library", count: media.length, icon: ImageIcon },
    { id: "leads", label: "Leads Inbox", count: newLeadsCount || leads.length, icon: Inbox },
  ];

  return (
    <section dir="ltr" className="w-full bg-background py-10 text-foreground sm:py-14">
      <div className="mx-auto max-w-6xl space-y-6 px-6">
        {/* Top Studio Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                7lol.online Studio CMS
              </h1>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium",
                  storageDriver === "postgresql"
                    ? "border-emerald-accent/40 bg-background text-emerald-accent"
                    : "border-border bg-muted text-muted-foreground",
                )}
              >
                <Database className="size-3" />
                <span>{storageDriver === "postgresql" ? "PostgreSQL" : "Local JSON Store"}</span>
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Publish bilingual posts with WebP images, update portfolio builds, and track incoming /start leads.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAll()}
              disabled={loadingData}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-accent"
            >
              <RefreshCw className={cn("size-3.5", loadingData && "animate-spin")} />
              <span>Sync</span>
            </button>
            <Link
              href="/guides"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground hover:bg-accent"
            >
              <span>View Site</span>
              <ExternalLink className="size-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-muted-foreground hover:text-destructive"
            >
              <LogOut className="size-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-border pb-4">
          {tabs.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium transition-colors sm:text-sm",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                <item.icon className="size-4" />
                <span>{item.label}</span>
                <span
                  className={cn(
                    "rounded px-1.5 py-0.5 font-mono text-[11px]",
                    active ? "bg-primary-foreground/20 text-primary-foreground" : "bg-muted text-foreground",
                  )}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Panel */}
        <div className="min-h-[420px]">
          {tab === "posts" && (
            <PostsManager
              posts={posts}
              media={media}
              onPostsChange={setPosts}
              onMediaAdded={(asset) => setMedia((prev) => [asset, ...prev])}
            />
          )}
          {tab === "solutions" && (
            <SolutionsManager
              solutions={solutions}
              media={media}
              onSolutionsChange={setSolutions}
              onMediaAdded={(asset) => setMedia((prev) => [asset, ...prev])}
            />
          )}
          {tab === "media" && <MediaLibrary media={media} onMediaChange={setMedia} />}
          {tab === "leads" && <LeadsInbox leads={leads} onLeadsChange={setLeads} />}
        </div>
      </div>
    </section>
  );
}
