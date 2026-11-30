"use client";

import * as React from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { cn } from "@/lib/utils";

export type TextScrollPreset =
  | "blur-reveal"
  | "color-shift"
  | "scale-reveal"
  | "slide";

function WordToken({
  word,
  index,
  total,
  progress,
  preset,
  accentIndices,
  prefersReduced,
}: {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
  preset: TextScrollPreset;
  accentIndices: Set<number>;
  prefersReduced: boolean;
}) {
  const safeTotal = Math.max(1, total);
  const start = (index / safeTotal) * 0.72;
  const end = Math.min(1, start + Math.max(0.18, 2.2 / safeTotal));
  const isAccent = accentIndices.has(index);

  const opacity = useTransform(
    progress,
    [start, end],
    prefersReduced ? [1, 1] : [preset === "color-shift" ? 0.22 : 0.14, 1],
  );

  const blurPx = useTransform(
    progress,
    [start, end],
    prefersReduced || preset !== "blur-reveal" ? [0, 0] : [7, 0],
  );

  const filter = useTransform(blurPx, (px) =>
    preset === "blur-reveal" && !prefersReduced ? `blur(${px.toFixed(2)}px)` : "none",
  );

  const scale = useTransform(
    progress,
    [start, end],
    prefersReduced || preset !== "scale-reveal" ? [1, 1] : [0.88, 1],
  );

  const y = useTransform(
    progress,
    [start, end],
    prefersReduced || preset !== "slide" ? [0, 0] : [18, 0],
  );

  return (
    <motion.span
      style={{ opacity, filter, scale, y }}
      className={cn(
        "inline-block will-change-[transform,opacity,filter]",
        isAccent ? "text-primary" : "text-foreground",
      )}
    >
      {word}{" "}
    </motion.span>
  );
}

/**
 * Scroll-scrubbed word-by-word typography manifesto adapted from 21st.dev #46718 (Text Scroll Reveal).
 * Supports both Arabic RTL and English LTR natively without splitting ligatures inside words.
 */
export function ScrollTextRevealBand({
  id,
  eyebrow,
  text,
  accentWords = [],
  preset = "blur-reveal",
  subtext,
  className,
}: {
  id?: string;
  eyebrow: string;
  text: string;
  accentWords?: string[];
  preset?: TextScrollPreset;
  subtext?: string;
  className?: string;
}) {
  const prefersReduced = Boolean(useReducedMotion());
  const containerRef = React.useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.78", "end 0.55"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 26,
    mass: 0.3,
  });

  const words = React.useMemo(() => text.trim().split(/\s+/), [text]);

  const accentIndices = React.useMemo(() => {
    const cleanAccents = accentWords.map((w) => w.toLowerCase().replace(/[.,،:؛!?]/g, ""));
    const set = new Set<number>();
    words.forEach((word, i) => {
      const normalized = word.toLowerCase().replace(/[.,،:؛!?]/g, "");
      if (cleanAccents.includes(normalized)) set.add(i);
    });
    return set;
  }, [words, accentWords]);

  return (
    <section
      id={id}
      data-scroll-beat
      ref={containerRef}
      className={cn(
        "relative min-h-[155vh] w-full border-y border-border bg-surface-subtle",
        className,
      )}
    >
      <div className="sticky top-16 flex min-h-[calc(100vh-4rem)] w-full items-center py-20">
        <div className="mx-auto w-full max-w-5xl px-6">
          <div className="mb-8 flex items-center gap-3">
            <span className="h-px w-8 bg-primary" />
            <span className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">
              {eyebrow}
            </span>
          </div>

          <h2 className="text-3xl leading-[1.32] font-semibold tracking-tight sm:text-5xl sm:leading-[1.24] lg:text-[3.4rem]">
            {words.map((word, idx) => (
              <WordToken
                key={`${idx}-${word}`}
                word={word}
                index={idx}
                total={words.length}
                progress={smoothProgress}
                preset={preset}
                accentIndices={accentIndices}
                prefersReduced={prefersReduced}
              />
            ))}
          </h2>

          {subtext ? (
            <p className="mt-10 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              {subtext}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
