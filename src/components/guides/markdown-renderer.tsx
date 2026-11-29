"use client";

import * as React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, Maximize2, X } from "lucide-react";
import { cn } from "@/lib/utils";

function extractText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return "";
}

function extractLanguage(node: React.ReactNode): string {
  if (React.isValidElement<{ className?: string }>(node)) {
    const match = /language-([a-zA-Z0-9_-]+)/.exec(node.props.className ?? "");
    if (match) return match[1];
  }
  return "code";
}

function CopyableCodeBlock({ children }: { children?: React.ReactNode }) {
  const [copied, setCopied] = React.useState(false);
  const rawCode = extractText(children).replace(/\n$/, "");
  const lang = extractLanguage(children);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div dir="ltr" className="my-5 overflow-hidden rounded-xl border border-border bg-surface-subtle">
      <div className="flex items-center justify-between border-b border-border bg-muted/60 px-4 py-2 font-mono text-[11px] text-muted-foreground">
        <span className="uppercase">{lang}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-border bg-background px-2 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:bg-accent"
        >
          {copied ? <Check className="size-3 text-emerald-accent" /> : <Copy className="size-3" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-6 text-foreground">
        <code>{rawCode}</code>
      </pre>
    </div>
  );
}

export function ImageLightbox({
  src,
  alt,
  onClose,
}: {
  src: string;
  alt: string;
  onClose: () => void;
}) {
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={alt || "Image preview"}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 sm:p-8"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[90vh] max-w-5xl flex-col overflow-hidden rounded-xl border border-border bg-card"
      >
        <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-2.5">
          <span className="truncate text-xs font-medium text-foreground">
            {alt || "Image Preview"}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="overflow-auto bg-background p-2 sm:p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            className="mx-auto max-h-[75vh] w-auto rounded-lg object-contain"
          />
        </div>
      </div>
    </div>
  );
}

export function MarkdownRenderer({
  content,
  dir,
  className,
}: {
  content: string;
  dir?: "rtl" | "ltr";
  className?: string;
}) {
  const [lightbox, setLightbox] = React.useState<{ src: string; alt: string } | null>(null);

  return (
    <div dir={dir} className={cn("space-y-4 text-foreground", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h2 className="mt-8 border-b border-border pb-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {children}
            </h2>
          ),
          h2: ({ children }) => (
            <h2 className="mt-8 border-b border-border pb-2 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-6 text-lg font-semibold tracking-tight text-foreground">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="text-sm leading-7 text-muted-foreground sm:text-base">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="list-disc space-y-1.5 ps-5 text-sm leading-7 text-muted-foreground sm:text-base">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal space-y-1.5 ps-5 text-sm leading-7 text-muted-foreground sm:text-base">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-7">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">{children}</strong>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-5 rounded-xl border border-primary/40 bg-card px-4 py-3 text-sm leading-relaxed text-foreground [&>p]:text-foreground">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-8 border-border" />,
          a: ({ href, children }) => {
            const isExternal = Boolean(href && /^https?:\/\//i.test(href));
            return (
              <a
                href={href}
                target={isExternal ? "_blank" : undefined}
                rel={isExternal ? "noopener noreferrer" : undefined}
                className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
              >
                {children}
              </a>
            );
          },
          pre: ({ children }) => <CopyableCodeBlock>{children}</CopyableCodeBlock>,
          code: ({ children, className: codeClass }) => (
            <code
              dir="ltr"
              className={cn(
                "rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-foreground",
                codeClass,
              )}
            >
              {children}
            </code>
          ),
          table: ({ children }) => (
            <div className="my-5 overflow-x-auto rounded-xl border border-border">
              <table className="w-full border-collapse text-start text-xs sm:text-sm">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="border-b border-border bg-muted/60 text-foreground">{children}</thead>
          ),
          th: ({ children }) => (
            <th className="px-3.5 py-2.5 text-start font-semibold">{children}</th>
          ),
          td: ({ children }) => (
            <td className="border-t border-border px-3.5 py-2.5 text-muted-foreground">
              {children}
            </td>
          ),
          img: ({ src, alt }) => {
            const imgSrc = typeof src === "string" ? src : "";
            const imgAlt = alt ?? "";
            if (!imgSrc) return null;
            return (
              <span className="my-5 block overflow-hidden rounded-xl border border-border bg-card">
                <button
                  type="button"
                  onClick={() => setLightbox({ src: imgSrc, alt: imgAlt })}
                  className="group relative block w-full cursor-zoom-in overflow-hidden bg-surface-subtle"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imgSrc}
                    alt={imgAlt}
                    loading="lazy"
                    className="mx-auto max-h-[520px] w-full object-contain transition-transform duration-300 group-hover:scale-[1.01]"
                  />
                  <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-md border border-border bg-background/90 px-2 py-1 text-[11px] font-medium text-foreground opacity-0 transition-opacity group-hover:opacity-100">
                    <Maximize2 className="size-3" />
                    <span>Zoom</span>
                  </span>
                </button>
                {imgAlt && (
                  <span className="block border-t border-border bg-card px-4 py-2 text-center text-xs text-muted-foreground">
                    {imgAlt}
                  </span>
                )}
              </span>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>

      {lightbox && (
        <ImageLightbox
          src={lightbox.src}
          alt={lightbox.alt}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
}
