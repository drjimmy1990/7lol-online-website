"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/* ============================================================================
 * SUBTLE ANIMATED BORDER BEAM (Inspired by 21st.dev #28347)
 * Pure typed CSS rotating conic light tracer masked strictly to a 1.5px border.
 * Zero runtime CSS bloat, zero layout shift, respects prefers-reduced-motion.
 * ============================================================================ */

const BEAM_STYLES = `
@property --atelier-beam-angle {
  syntax: "<angle>";
  initial-value: 0deg;
  inherits: false;
}

@keyframes atelier-beam-spin {
  to {
    --atelier-beam-angle: 360deg;
  }
}

.atelier-border-beam {
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1.5px;
  pointer-events: none;
  background: conic-gradient(
    from var(--atelier-beam-angle),
    transparent 0deg,
    transparent 245deg,
    rgba(255, 122, 47, 0.85) 305deg,
    rgba(255, 196, 154, 0.95) 326deg,
    rgba(16, 185, 129, 0.65) 344deg,
    transparent 360deg
  );
  -webkit-mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  animation: atelier-beam-spin var(--beam-duration, 7.5s) linear infinite;
}

@media (prefers-reduced-motion: reduce) {
  .atelier-border-beam {
    animation: none !important;
    opacity: 0.45;
  }
}
`;

export function AtelierBorderBeam({
  duration = 7.5,
  className,
}: {
  duration?: number;
  className?: string;
}) {
  return (
    <>
      <style>{BEAM_STYLES}</style>
      <div
        aria-hidden="true"
        className={cn("atelier-border-beam", className)}
        style={{ "--beam-duration": `${duration}s` } as React.CSSProperties}
      />
    </>
  );
}
