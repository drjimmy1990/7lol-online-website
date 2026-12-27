import type { Project } from "@/data/projects";

export const CATS: Record<string, string>;
export type WorkItem = { intro?: true; outro?: true } & Partial<Record<string, unknown>>;
export function workItems(work: readonly Project[]): WorkItem[];
export function panelsHTML(items: WorkItem[]): string;
