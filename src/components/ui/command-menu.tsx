"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ChevronRight, CornerDownLeft, Search } from "lucide-react";
import { motion } from "motion/react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

export type CommandItem = {
  id: string;
  label: string;
  type: string;
  icon?: ReactNode;
  description?: string;
  keywords?: string[];
  shortcut?: string[];
  disabled?: boolean;
  children?: CommandItem[];
  onSelect?: () => void;
};

export type CommandFilter = {
  id: string;
  label: string;
};

export type CommandLabels = {
  dialog: string;
  esc: string;
  nestedPlaceholder: string;
  recent: string;
  all: string;
  empty: string;
  emptyHint: string;
  showAll: string;
  nothingYet: string;
  navigate: string;
  select: string;
  back: string;
  filter: string;
  result: string;
  results: string;
};

export const DEFAULT_LABELS: CommandLabels = {
  dialog: "Command menu",
  esc: "Esc",
  nestedPlaceholder: "Search…",
  recent: "Recent",
  all: "All",
  empty: "No results for “{query}”",
  emptyHint: "Try another keyword or clear the filter.",
  showAll: "Show all {count}",
  nothingYet: "Nothing here yet",
  navigate: "Navigate",
  select: "Select",
  back: "Back",
  filter: "Filter",
  result: "result",
  results: "results",
};

const fill = (text: string, vars: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ""));

type Hit = { item: CommandItem; score: number; idx: number[] | null };
const WORD_START = /[\s\-_/.]/;

function matchText(query: string, text: string): { score: number; idx: number[] } | null {
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  const at = t.indexOf(q);
  if (at !== -1) {
    const bonus = at === 0 ? 30 : WORD_START.test(t[at - 1]) ? 15 : 0;
    return { score: 100 + bonus - at * 0.5, idx: Array.from({ length: q.length }, (_, i) => at + i) };
  }
  const letters = q.replace(/\s/g, "");
  if (letters.length < 2) return null;
  const idx: number[] = [];
  let score = 0;
  let from = 0;
  for (const ch of letters) {
    const found = t.indexOf(ch, from);
    if (found === -1) return null;
    const run = idx.length > 0 && found === idx[idx.length - 1] + 1;
    const start = found === 0 || WORD_START.test(t[found - 1]);
    score += 10 + (run ? 8 : 0) + (start ? 6 : 0);
    idx.push(found);
    from = found + 1;
  }
  return { score, idx };
}

function rank(items: CommandItem[], query: string): Hit[] {
  const q = query.trim();
  if (!q) return items.map((item) => ({ item, score: 0, idx: null }));
  const hits: Hit[] = [];
  for (const item of items) {
    const byLabel = matchText(q, item.label);
    let best: Hit | null = byLabel ? { item, score: byLabel.score, idx: byLabel.idx } : null;
    for (const text of [item.description, ...(item.keywords ?? [])]) {
      if (!text || !text.toLowerCase().includes(q.toLowerCase())) continue;
      if (!best || best.score < 40) best = { item, score: 40, idx: null };
    }
    if (best) hits.push(best);
  }
  return hits.sort((a, b) => b.score - a.score);
}

const noop = () => () => {};
const detectMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

function Kbd({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <kbd
      className={cn(
        "inline-flex h-5 min-w-5 items-center justify-center rounded border border-border bg-background px-1 font-mono text-[10px] font-medium text-muted-foreground",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

type Group = { id: string; label: string; hits: Hit[] };

export type CommandMenuProps = {
  items: CommandItem[];
  filters?: CommandFilter[];
  placeholder?: string;
  triggerLabel?: string;
  shortcut?: string;
  showFilters?: boolean;
  labels?: Partial<CommandLabels>;
  dir?: "rtl" | "ltr";
  compactTrigger?: boolean;
  onSelect?: (item: CommandItem) => void;
  className?: string;
};

export function CommandMenu({
  items,
  filters = [],
  placeholder = "Search systems, bots & guides...",
  triggerLabel,
  shortcut = "k",
  showFilters = true,
  labels,
  dir = "rtl",
  compactTrigger = false,
  onSelect,
  className,
}: CommandMenuProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [active, setActive] = useState(0);
  const uid = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const mac = useSyncExternalStore(noop, detectMac, () => false);
  const client = useSyncExternalStore(noop, () => true, () => false);
  const L = useMemo<CommandLabels>(() => ({ ...DEFAULT_LABELS, ...labels }), [labels]);

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === shortcut.toLowerCase()) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const closeMenu = () => {
    setOpen(false);
    setQuery("");
    setFilter("all");
    setActive(0);
  };

  const hits = useMemo(() => rank(items, query), [items, query]);
  const counts = useMemo(() => {
    const c: Record<string, number> = {};
    for (const h of hits) c[h.item.type] = (c[h.item.type] ?? 0) + 1;
    return c;
  }, [hits]);

  const groups = useMemo<Group[]>(() => {
    const shown = filter === "all" ? hits : hits.filter((h) => h.item.type === filter);
    const out: Group[] = [];
    const known = new Set(filters.map((f) => f.id));
    const types = [
      ...filters,
      ...[...new Set(shown.map((h) => h.item.type))]
        .filter((t) => !known.has(t))
        .map((t) => ({ id: t, label: t })),
    ];
    for (const f of types) {
      const group = shown.filter((h) => h.item.type === f.id);
      if (group.length) out.push({ id: f.id, label: f.label, hits: group });
    }
    return out;
  }, [hits, filter, filters]);

  const rows = useMemo(() => groups.flatMap((g) => g.hits), [groups]);
  const current = rows.length ? Math.min(active, rows.length - 1) : -1;

  const runItem = (item: CommandItem) => {
    if (item.disabled) return;
    item.onSelect?.();
    onSelect?.(item);
    closeMenu();
  };

  const onDialogKeyDown = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closeMenu();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!rows.length) return;
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((prev) => (prev + step + rows.length) % rows.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (current >= 0 && rows[current]) runItem(rows[current].item);
    }
  };

  const filterTabs = [{ id: "all", label: L.all }, ...filters];
  let rowIndex = 0;

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={cn(
          "inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-border bg-muted px-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
          compactTrigger ? "size-9 justify-center px-0" : "min-w-44 justify-between",
          className,
        )}
        aria-label={triggerLabel ?? placeholder}
      >
        <span className="flex items-center gap-2 truncate">
          <Search className="size-4 shrink-0" aria-hidden="true" />
          {!compactTrigger && <span className="truncate text-xs">{triggerLabel ?? placeholder}</span>}
        </span>
        {!compactTrigger && shortcut && (
          <span className="flex shrink-0 items-center gap-1" dir="ltr">
            <Kbd>{mac ? "⌘" : "Ctrl"}</Kbd>
            <Kbd>{shortcut.toUpperCase()}</Kbd>
          </span>
        )}
      </button>

      {client &&
        open &&
        createPortal(
          <motion.div
            dir={dir}
            className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[12vh]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.12 }}
            onMouseDown={(e) => e.target === e.currentTarget && closeMenu()}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label={L.dialog}
              onKeyDown={onDialogKeyDown}
              className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-muted p-2 text-foreground shadow-xl"
            >
              <div className="flex h-12 items-center gap-3 ps-3 pe-2">
                <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <input
                  autoFocus
                  role="combobox"
                  aria-expanded="true"
                  aria-controls={`${uid}-list`}
                  autoComplete="off"
                  spellCheck={false}
                  value={query}
                  placeholder={placeholder}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActive(0);
                  }}
                  className="h-full min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                />
                <button
                  type="button"
                  onClick={closeMenu}
                  className="rounded-md border border-border bg-background px-2 py-1 font-mono text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {L.esc}
                </button>
              </div>

              {showFilters && filters.length > 0 && (
                <div role="tablist" className="flex gap-1 overflow-x-auto px-1 pb-2">
                  {filterTabs.map((f) => {
                    const on = filter === f.id;
                    const n = f.id === "all" ? hits.length : (counts[f.id] ?? 0);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        role="tab"
                        aria-selected={on}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setFilter(f.id);
                          setActive(0);
                        }}
                        className={cn(
                          "flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition-colors",
                          on
                            ? "border-border bg-background text-foreground"
                            : "border-transparent text-muted-foreground hover:text-foreground",
                        )}
                      >
                        <span>{f.label}</span>
                        <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{n}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="overflow-hidden rounded-xl border border-border bg-background">
                <div
                  ref={listRef}
                  role="listbox"
                  id={`${uid}-list`}
                  className="max-h-[min(24rem,56vh)] overflow-y-auto p-1.5"
                >
                  {rows.length === 0 ? (
                    <div className="flex flex-col items-center gap-1 px-4 py-10 text-center">
                      <p className="text-sm font-medium text-foreground">
                        {query.trim() ? fill(L.empty, { query: query.trim() }) : L.nothingYet}
                      </p>
                      <p className="text-xs text-muted-foreground">{L.emptyHint}</p>
                      {filter !== "all" && hits.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setFilter("all")}
                          className="mt-2 text-xs font-medium text-primary underline underline-offset-4 cursor-pointer"
                        >
                          {fill(L.showAll, { count: hits.length })}
                        </button>
                      )}
                    </div>
                  ) : (
                    groups.map((group) => (
                      <div key={group.id} role="group" className="pb-1.5 last:pb-0">
                        <div className="px-2.5 pb-1 pt-2 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                          {group.label}
                        </div>
                        {group.hits.map((hit) => {
                          const i = rowIndex++;
                          const isActive = i === current;
                          const { item } = hit;
                          return (
                            <div
                              key={item.id}
                              role="option"
                              aria-selected={isActive}
                              onPointerMove={() => i !== current && setActive(i)}
                              onClick={() => runItem(item)}
                              className={cn(
                                "flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 transition-colors",
                                isActive ? "bg-accent text-foreground" : "text-foreground/85 hover:bg-accent/60",
                              )}
                            >
                              {item.icon && (
                                <span className="grid size-6 shrink-0 place-items-center text-muted-foreground">
                                  {item.icon}
                                </span>
                              )}
                              <span className="flex min-w-0 flex-1 flex-col">
                                <span className="truncate text-sm font-medium">{item.label}</span>
                                {item.description && (
                                  <span className="truncate text-xs text-muted-foreground">{item.description}</span>
                                )}
                              </span>
                              {item.children?.length ? (
                                <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
                              ) : isActive ? (
                                <CornerDownLeft className="size-4 shrink-0 text-muted-foreground" />
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 px-2 pb-0.5 pt-2 text-[11px] text-muted-foreground">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Kbd>↑</Kbd>
                    <Kbd>↓</Kbd>
                    <span>{L.navigate}</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Kbd>↵</Kbd>
                    <span>{L.select}</span>
                  </span>
                </div>
                <span className="font-mono tabular-nums">
                  {rows.length} {rows.length === 1 ? L.result : L.results}
                </span>
              </div>
            </div>
          </motion.div>,
          document.body,
        )}
    </>
  );
}

export default CommandMenu;
