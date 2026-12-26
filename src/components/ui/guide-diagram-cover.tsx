"use client";

import type { GuideArticle } from "@/data/site-content";

/**
 * Clean, zero-gradient flat Swiss architectural SVG cover diagrams for /guides articles.
 * Automatically adapts to Light & Dark themes using currentColor and CSS tokens.
 */
export function GuideDiagramCover({
  kind,
  className = "",
}: {
  kind: GuideArticle["diagramKind"];
  className?: string;
}) {
  return (
    <div
      dir="ltr"
      className={`relative flex h-48 w-full items-center justify-center overflow-hidden border-b border-border bg-surface-subtle p-4 ${className}`}
    >
      <svg
        viewBox="0 0 360 170"
        className="h-full w-full max-w-[340px]"
        role="img"
        aria-label={kind}
      >
        {/* Subtle flat blueprint grid */}
        <defs>
          <pattern id={`g-${kind}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="var(--border)" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="360" height="170" fill={`url(#g-${kind})`} />

        {kind === "whatsapp-flow" && (
          <g>
            <rect x="20" y="55" width="84" height="58" rx="8" fill="var(--card)" stroke="var(--border)" strokeWidth="1.4" />
            <text x="62" y="79" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--foreground)" fontFamily="var(--font-mono)">WHATSAPP</text>
            <text x="62" y="96" textAnchor="middle" fontSize="8" fill="var(--muted-foreground)">Egyptian AR</text>
            <path d="M104 84 H136" stroke="var(--primary)" strokeWidth="1.8" />
            <rect x="136" y="45" width="90" height="78" rx="8" fill="var(--primary)" />
            <text x="181" y="79" textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--primary-foreground)" fontFamily="var(--font-mono)">AI ROUTER</text>
            <text x="181" y="97" textAnchor="middle" fontSize="8" fill="#3B4A0C" fontFamily="var(--font-mono)">Tool-Calling</text>
            <path d="M226 84 H258" stroke="var(--primary)" strokeWidth="1.8" />
            <rect x="258" y="55" width="84" height="58" rx="8" fill="var(--card)" stroke="var(--border)" strokeWidth="1.4" />
            <text x="300" y="79" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--foreground)" fontFamily="var(--font-mono)">POS / CRM</text>
            <text x="300" y="96" textAnchor="middle" fontSize="8" fill="var(--emerald)">Ticket #482</text>
          </g>
        )}

        {kind === "system-architecture" && (
          <g>
            <rect x="28" y="28" width="128" height="114" rx="8" fill="var(--card)" stroke="var(--border)" strokeDasharray="4 3" strokeWidth="1.4" />
            <text x="92" y="52" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--muted-foreground)" fontFamily="var(--font-mono)">SPREADSHEETS</text>
            <rect x="44" y="66" width="96" height="18" rx="4" fill="var(--muted)" />
            <rect x="44" y="92" width="96" height="18" rx="4" fill="var(--muted)" />
            <path d="M156 85 H198" stroke="var(--primary)" strokeWidth="2" />
            <rect x="198" y="28" width="134" height="114" rx="8" fill="var(--card)" stroke="var(--primary)" strokeWidth="1.8" />
            <text x="265" y="52" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--primary)" fontFamily="var(--font-mono)">7LOL CUSTOM OS</text>
            <rect x="214" y="66" width="102" height="20" rx="4" fill="var(--primary)" />
            <text x="265" y="79" textAnchor="middle" fontSize="8" fill="var(--primary-foreground)" fontFamily="var(--font-mono)">Unified Database</text>
            <rect x="214" y="94" width="102" height="20" rx="4" fill="var(--muted)" />
            <text x="265" y="107" textAnchor="middle" fontSize="8" fill="var(--foreground)" fontFamily="var(--font-mono)">RBAC + Live KPIs</text>
          </g>
        )}

        {kind === "mobile-sync" && (
          <g>
            <rect x="26" y="22" width="76" height="40" rx="6" fill="var(--card)" stroke="var(--border)" strokeWidth="1.4" />
            <text x="64" y="46" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--foreground)" fontFamily="var(--font-mono)">NEXT.JS</text>
            <rect x="26" y="108" width="76" height="40" rx="6" fill="var(--card)" stroke="var(--border)" strokeWidth="1.4" />
            <text x="64" y="132" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--foreground)" fontFamily="var(--font-mono)">MOBILE</text>
            <path d="M102 42 H142 V85 H158 M102 128 H142 V85" fill="none" stroke="var(--primary)" strokeWidth="1.6" />
            <rect x="158" y="56" width="84" height="58" rx="8" fill="var(--primary)" />
            <text x="200" y="82" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--primary-foreground)" fontFamily="var(--font-mono)">ATOMIC API</text>
            <text x="200" y="97" textAnchor="middle" fontSize="7.5" fill="#3B4A0C" fontFamily="var(--font-mono)">Idempotent</text>
            <path d="M242 85 H268" stroke="var(--primary)" strokeWidth="1.6" />
            <rect x="268" y="56" width="70" height="58" rx="8" fill="var(--card)" stroke="var(--border)" strokeWidth="1.4" />
            <text x="303" y="89" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--foreground)" fontFamily="var(--font-mono)">POSTGRES</text>
          </g>
        )}

        {kind === "rag-pipeline" && (
          <g>
            <rect x="18" y="34" width="82" height="40" rx="6" fill="var(--card)" stroke="var(--border)" strokeWidth="1.4" />
            <text x="59" y="58" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="var(--foreground)" fontFamily="var(--font-mono)">BM25 EXACT</text>
            <rect x="18" y="94" width="82" height="40" rx="6" fill="var(--card)" stroke="var(--border)" strokeWidth="1.4" />
            <text x="59" y="118" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="var(--foreground)" fontFamily="var(--font-mono)">PGVECTOR</text>
            <path d="M100 54 H134 V84 H150 M100 114 H134 V84" fill="none" stroke="var(--primary)" strokeWidth="1.6" />
            <rect x="150" y="54" width="82" height="60" rx="8" fill="var(--primary)" />
            <text x="191" y="81" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--primary-foreground)" fontFamily="var(--font-mono)">RRF FUSION</text>
            <text x="191" y="96" textAnchor="middle" fontSize="7.5" fill="#3B4A0C" fontFamily="var(--font-mono)">Grounded</text>
            <path d="M232 84 H256" stroke="var(--primary)" strokeWidth="1.6" />
            <rect x="256" y="54" width="86" height="60" rx="8" fill="var(--card)" stroke="var(--border)" strokeWidth="1.4" />
            <text x="299" y="81" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--foreground)" fontFamily="var(--font-mono)">VERIFIED</text>
            <text x="299" y="96" textAnchor="middle" fontSize="7.5" fill="var(--emerald)" fontFamily="var(--font-mono)">0 Hallucination</text>
          </g>
        )}

        {kind === "rbac-shield" && (
          <g>
            <rect x="34" y="34" width="90" height="102" rx="8" fill="var(--card)" stroke="var(--border)" strokeWidth="1.4" />
            <text x="79" y="58" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="var(--foreground)" fontFamily="var(--font-mono)">ROLES</text>
            <text x="79" y="80" textAnchor="middle" fontSize="8" fill="var(--primary)" fontFamily="var(--font-mono)">Owner · Full</text>
            <text x="79" y="98" textAnchor="middle" fontSize="8" fill="var(--muted-foreground)" fontFamily="var(--font-mono)">Manager · Branch</text>
            <text x="79" y="116" textAnchor="middle" fontSize="8" fill="var(--muted-foreground)" fontFamily="var(--font-mono)">Cashier · POS</text>
            <path d="M124 85 H158" stroke="var(--primary)" strokeWidth="1.8" />
            <rect x="158" y="48" width="80" height="74" rx="8" fill="var(--primary)" />
            <text x="198" y="82" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="var(--primary-foreground)" fontFamily="var(--font-mono)">RLS GUARD</text>
            <text x="198" y="98" textAnchor="middle" fontSize="7.5" fill="#3B4A0C" fontFamily="var(--font-mono)">Server-Side</text>
            <path d="M238 85 H266" stroke="var(--primary)" strokeWidth="1.8" />
            <rect x="266" y="48" width="68" height="74" rx="8" fill="var(--card)" stroke="var(--border)" strokeWidth="1.4" />
            <text x="300" y="82" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--foreground)" fontFamily="var(--font-mono)">AUDIT</text>
            <text x="300" y="98" textAnchor="middle" fontSize="7.5" fill="var(--emerald)" fontFamily="var(--font-mono)">Immutable</text>
          </g>
        )}

        {kind === "n8n-webhooks" && (
          <g>
            {[
              { x: 18, label: "ORDER", sub: "HMAC" },
              { x: 106, label: "N8N FLOW", sub: "Trigger", accent: true },
              { x: 194, label: "INVOICE", sub: "Auto PDF" },
              { x: 282, label: "DIGEST", sub: "WhatsApp" },
            ].map((node, i) => (
              <g key={node.label}>
                {i > 0 && <path d={`M${node.x - 22} 85 H${node.x}`} stroke="var(--primary)" strokeWidth="1.6" />}
                <rect
                  x={node.x}
                  y="56"
                  width="66"
                  height="58"
                  rx="8"
                  fill={node.accent ? "var(--primary)" : "var(--card)"}
                  stroke={node.accent ? "var(--primary)" : "var(--border)"}
                  strokeWidth="1.4"
                />
                <text
                  x={node.x + 33}
                  y="81"
                  textAnchor="middle"
                  fontSize="8.5"
                  fontWeight="700"
                  fill={node.accent ? "var(--primary-foreground)" : "var(--foreground)"}
                  fontFamily="var(--font-mono)"
                >
                  {node.label}
                </text>
                <text
                  x={node.x + 33}
                  y="97"
                  textAnchor="middle"
                  fontSize="7.5"
                  fill={node.accent ? "#3B4A0C" : "var(--muted-foreground)"}
                  fontFamily="var(--font-mono)"
                >
                  {node.sub}
                </text>
              </g>
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}

export default GuideDiagramCover;
