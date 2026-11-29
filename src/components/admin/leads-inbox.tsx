"use client";

import * as React from "react";
import { ExternalLink, Mail, MessageSquare } from "lucide-react";
import type { CmsLead, LeadStatus } from "@/lib/cms/types";
import { formatCmsDate } from "@/lib/cms/format";
import { cn } from "@/lib/utils";

const STATUS_OPTIONS: LeadStatus[] = ["new", "contacted", "qualified", "archived"];

function getContactHref(contact: string): { kind: "whatsapp" | "email" | "none"; href: string } {
  const trimmed = contact.trim();
  if (trimmed.includes("@")) {
    return { kind: "email", href: `mailto:${trimmed}` };
  }
  const digits = trimmed.replace(/[^\d]/g, "");
  if (digits.length >= 8) {
    return { kind: "whatsapp", href: `https://wa.me/${digits}` };
  }
  return { kind: "none", href: "" };
}

export function LeadsInbox({
  leads,
  onLeadsChange,
}: {
  leads: CmsLead[];
  onLeadsChange: (next: CmsLead[]) => void;
}) {
  const [filter, setFilter] = React.useState<"all" | LeadStatus>("all");

  const visible = filter === "all" ? leads : leads.filter((l) => l.status === filter);

  const handleStatusChange = async (leadId: string, status: LeadStatus) => {
    const res = await fetch(`/api/admin/leads/${leadId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const data = (await res.json()) as { lead: CmsLead };
      onLeadsChange(leads.map((l) => (l.id === leadId ? data.lead : l)));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Leads Inbox ({leads.length})</h2>
          <p className="text-xs text-muted-foreground">
            Every project brief submitted via /start is captured here (and forwarded to n8n if configured).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-muted p-1">
          {(["all", ...STATUS_OPTIONS] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={cn(
                "cursor-pointer rounded-md px-2.5 py-1 font-mono text-[11px] font-medium uppercase",
                filter === status
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          No project briefs in this view yet.
        </div>
      ) : (
        <div className="space-y-3">
          {visible.map((lead) => {
            const action = getContactHref(lead.contact);
            return (
              <div
                key={lead.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-start"
              >
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-foreground">
                      {lead.name}
                    </span>
                    <span className="font-mono text-xs text-primary" dir="ltr">
                      {lead.contact}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      · {formatCmsDate(lead.createdAt, "en")}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                    <span className="rounded border border-border bg-muted px-2 py-0.5 text-foreground">
                      track: {lead.track}
                    </span>
                    <span className="rounded border border-border bg-muted px-2 py-0.5 text-foreground">
                      sector: {lead.sector}
                    </span>
                    <span className="rounded border border-border bg-muted px-2 py-0.5 text-foreground">
                      timeline: {lead.timeline}
                    </span>
                    {lead.features.map((f) => (
                      <span
                        key={f}
                        className="rounded border border-primary/30 bg-background px-2 py-0.5 text-primary"
                      >
                        {f}
                      </span>
                    ))}
                  </div>

                  {lead.notes && (
                    <p className="rounded-lg border border-border bg-surface-subtle p-2.5 text-xs leading-relaxed text-foreground">
                      {lead.notes}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {action.kind !== "none" && (
                    <a
                      href={action.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-background px-2.5 text-xs font-medium text-foreground hover:bg-accent"
                    >
                      {action.kind === "whatsapp" ? (
                        <MessageSquare className="size-3.5 text-emerald-accent" />
                      ) : (
                        <Mail className="size-3.5 text-primary" />
                      )}
                      <span>{action.kind === "whatsapp" ? "WhatsApp" : "Email"}</span>
                      <ExternalLink className="size-3" />
                    </a>
                  )}

                  <select
                    aria-label="Lead status"
                    value={lead.status}
                    onChange={(e) =>
                      void handleStatusChange(lead.id, e.target.value as LeadStatus)
                    }
                    className="h-8 rounded-md border border-border bg-background px-2 font-mono text-xs text-foreground outline-none focus-visible:border-primary"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
