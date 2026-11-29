"use client";

import * as React from "react";
import { ArrowRightIcon, CheckIcon, ChevronDownIcon, GlobeIcon } from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useIsPresent,
  type HTMLMotionProps,
} from "motion/react";
import { cn } from "@/lib/utils";

export interface LocaleOption {
  code: string;
  label: string;
  shortLabel?: string;
  rtl?: boolean;
}

export interface NavLinkItem {
  label: string;
  href: string;
}

export interface NavBarProps extends Omit<
  React.ComponentPropsWithoutRef<"nav">,
  "defaultValue" | "onChange"
> {
  logo?: React.ReactNode;
  links?: NavLinkItem[];
  activeHref?: string;
  locales?: LocaleOption[];
  value?: string;
  onValueChange?: (code: string) => void;
  cta?: { label: string; href: string };
  extraActions?: React.ReactNode;
  mobileExtraActions?: React.ReactNode;
  sticky?: boolean;
  linkComponent?: React.ElementType;
}

const Panel = React.forwardRef<HTMLDivElement, HTMLMotionProps<"div">>(function Panel(props, ref) {
  const isPresent = useIsPresent();
  return (
    <motion.div
      ref={ref}
      aria-hidden={isPresent ? undefined : true}
      {...props}
      style={{ ...props.style, pointerEvents: isPresent ? undefined : "none" }}
    />
  );
});

const FOCUS_RING = "outline-none focus-visible:ring-2 focus-visible:ring-ring";

const GHOST_BUTTON = cn(
  "inline-flex items-center justify-center rounded-md text-sm font-medium text-muted-foreground transition-colors no-underline select-none cursor-pointer",
  "hover:bg-accent hover:text-accent-foreground aria-expanded:bg-accent aria-expanded:text-accent-foreground",
  FOCUS_RING,
);

const EASE = [0.16, 1, 0.3, 1] as const;

export const NavBar = React.forwardRef<HTMLElement, NavBarProps>(function NavBar(
  {
    logo,
    links = [],
    activeHref,
    locales = [],
    value = "ar",
    onValueChange,
    cta,
    extraActions,
    mobileExtraActions,
    sticky = true,
    className,
    dir,
    linkComponent: Link = "a",
    ...rest
  },
  forwardedRef,
) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [langOpen, setLangOpen] = React.useState<"desktop" | "mobile" | null>(null);
  const [hoveredHref, setHoveredHref] = React.useState<string | null>(null);
  const langRef = React.useRef<HTMLDivElement>(null);
  const mobileLangRef = React.useRef<HTMLDivElement>(null);
  const menuId = React.useId();

  const activeLocale = locales.find((l) => l.code === value) ?? locales[0];
  const direction = dir ?? (activeLocale?.rtl ? "rtl" : "ltr");
  const highlightedHref = hoveredHref ?? activeHref ?? null;

  React.useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (langRef.current?.contains(target) || mobileLangRef.current?.contains(target)) return;
      setLangOpen(null);
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setLangOpen(null);
        setMobileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const langDropdown = (
    <Panel
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.14, ease: EASE }}
      className="absolute end-0 top-full z-50 mt-2 min-w-40 overflow-hidden rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md"
    >
      <div role="listbox" aria-label="Select language">
        {locales.map((item) => {
          const isCurrent = item.code === value;
          return (
            <button
              key={item.code}
              type="button"
              role="option"
              dir={item.rtl ? "rtl" : "ltr"}
              aria-selected={isCurrent}
              onClick={() => {
                onValueChange?.(item.code);
                setLangOpen(null);
              }}
              className={cn(
                "flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-start text-sm transition-colors",
                isCurrent ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <span>{item.label}</span>
              <CheckIcon
                aria-hidden="true"
                className={cn("size-4 shrink-0 text-primary", isCurrent ? "opacity-100" : "opacity-0")}
              />
            </button>
          );
        })}
      </div>
    </Panel>
  );

  const ctaClass = cn(
    "group inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-primary px-4 text-sm font-medium whitespace-nowrap text-primary-foreground no-underline transition-colors hover:bg-primary/90",
    FOCUS_RING,
  );

  const ctaArrow = (
    <ArrowRightIcon
      aria-hidden="true"
      className="-me-0.5 size-4 transition-transform duration-200 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
    />
  );

  return (
    <MotionConfig reducedMotion="user">
      <nav
        ref={forwardedRef}
        {...rest}
        dir={direction}
        className={cn(
          "z-50 w-full border-b border-border bg-background text-foreground",
          sticky ? "sticky top-0" : "relative",
          className,
        )}
      >
        {/* Desktop */}
        <div className="mx-auto hidden h-16 max-w-6xl items-center justify-between gap-4 px-6 md:flex">
          {logo && <div className="flex shrink-0 items-center">{logo}</div>}

          {links.length > 0 && (
            <div
              className="flex items-center gap-1"
              onMouseLeave={() => setHoveredHref(null)}
            >
              {links.map((link) => {
                const isActive = link.href === activeHref;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isActive ? "page" : undefined}
                    onMouseEnter={() => setHoveredHref(link.href)}
                    onFocus={() => setHoveredHref(link.href)}
                    onBlur={() => setHoveredHref(null)}
                    className={cn(
                      "relative rounded-md px-3 py-1.5 text-sm font-medium no-underline transition-colors",
                      isActive || hoveredHref === link.href
                        ? "text-foreground"
                        : "text-muted-foreground",
                      FOCUS_RING,
                    )}
                  >
                    {highlightedHref === link.href && (
                      <motion.span
                        aria-hidden="true"
                        layoutId={`${menuId}-link-highlight`}
                        transition={{ type: "spring", bounce: 0.15, duration: 0.35 }}
                        className="absolute inset-0 rounded-md bg-accent"
                      />
                    )}
                    <span className="relative">{link.label}</span>
                  </Link>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {extraActions}

            {locales.length > 0 && activeLocale && (
              <div ref={langRef} className="relative">
                <button
                  type="button"
                  onClick={() => setLangOpen(langOpen === "desktop" ? null : "desktop")}
                  className={cn(GHOST_BUTTON, "h-9 gap-1.5 border border-border px-2.5")}
                  aria-expanded={langOpen === "desktop"}
                  aria-haspopup="listbox"
                  aria-label={`Language: ${activeLocale.label}`}
                >
                  <GlobeIcon aria-hidden="true" className="size-4 shrink-0" />
                  <span className="text-xs font-semibold">{activeLocale.shortLabel ?? activeLocale.code.toUpperCase()}</span>
                  <ChevronDownIcon
                    aria-hidden="true"
                    className={cn(
                      "size-3.5 shrink-0 opacity-60 transition-transform duration-200",
                      langOpen === "desktop" && "rotate-180",
                    )}
                  />
                </button>
                <AnimatePresence>{langOpen === "desktop" && langDropdown}</AnimatePresence>
              </div>
            )}

            {cta && (
              <Link href={cta.href} className={cn(ctaClass, "ms-1")}>
                {cta.label}
                {ctaArrow}
              </Link>
            )}
          </div>
        </div>

        {/* Mobile */}
        <div className="flex h-14 items-center justify-between px-4 md:hidden">
          {logo && <div className="flex shrink-0 items-center">{logo}</div>}

          <div className="flex items-center gap-1">
            {mobileExtraActions}

            {locales.length > 0 && activeLocale && (
              <div ref={mobileLangRef} className="relative">
                <button
                  type="button"
                  onClick={() => setLangOpen(langOpen === "mobile" ? null : "mobile")}
                  className={cn(GHOST_BUTTON, "h-9 gap-1 border border-border px-2")}
                  aria-expanded={langOpen === "mobile"}
                  aria-haspopup="listbox"
                  aria-label={`Language: ${activeLocale.label}`}
                >
                  <GlobeIcon aria-hidden="true" className="size-4" />
                  <span className="text-xs font-semibold">{activeLocale.shortLabel ?? activeLocale.code.toUpperCase()}</span>
                </button>
                <AnimatePresence>{langOpen === "mobile" && langDropdown}</AnimatePresence>
              </div>
            )}

            <button
              type="button"
              className={cn(GHOST_BUTTON, "relative size-9 text-foreground")}
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
              aria-expanded={mobileOpen}
              aria-controls={mobileOpen ? menuId : undefined}
            >
              <span aria-hidden="true" className="relative block h-3 w-4">
                <motion.span
                  className="absolute inset-x-0 top-0 h-0.5 rounded-full bg-current"
                  initial={false}
                  animate={mobileOpen ? { y: 5, rotate: 45 } : { y: 1, rotate: 0 }}
                  transition={{ duration: 0.2, ease: EASE }}
                />
                <motion.span
                  className="absolute inset-x-0 top-0 h-0.5 rounded-full bg-current"
                  initial={false}
                  animate={mobileOpen ? { y: 5, rotate: -45 } : { y: 9, rotate: 0 }}
                  transition={{ duration: 0.2, ease: EASE }}
                />
              </span>
            </button>
          </div>
        </div>

        {/* Mobile menu panel */}
        <AnimatePresence initial={false}>
          {mobileOpen && (
            <Panel
              id={menuId}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: EASE }}
              className="overflow-hidden border-t border-border bg-background md:hidden"
            >
              <div className="flex flex-col gap-1 p-3">
                {links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={link.href === activeHref ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center rounded-md px-3 py-2.5 text-sm font-medium text-muted-foreground no-underline transition-colors",
                      "hover:bg-accent hover:text-accent-foreground aria-[current=page]:bg-accent aria-[current=page]:text-accent-foreground",
                      FOCUS_RING,
                    )}
                  >
                    {link.label}
                  </Link>
                ))}
                {cta && (
                  <div className="mt-2 border-t border-border pt-3">
                    <Link
                      href={cta.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(ctaClass, "w-full")}
                    >
                      {cta.label}
                      {ctaArrow}
                    </Link>
                  </div>
                )}
              </div>
            </Panel>
          )}
        </AnimatePresence>
      </nav>
    </MotionConfig>
  );
});

export default NavBar;
