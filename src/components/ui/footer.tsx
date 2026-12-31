import Link from "next/link";
import { FOOTER_ITEMS, FOOTER_LINE, isOutside } from "@/components/site-nav";

/** Footer for the regular pages: the same links and the same styles (site-chrome.css) as siteFooterHTML(). Only the
 * pages under this layout are Links; the rest have another root layout or are finished documents, so going there is a
 * full page load anyway. */
const SAME_LAYOUT = new Set(["/lab", "/start", "/privacy", "/terms"]);

export function SiteFooter() {
  return (
    <footer className="site-ftr">
      <div>
        © {new Date().getFullYear()} {FOOTER_LINE}
      </div>
      <nav aria-label="روابط الموقع">
        {FOOTER_ITEMS.map((i) =>
          SAME_LAYOUT.has(i.href) ? (
            <Link key={i.href} href={i.href}>
              {i.label}
            </Link>
          ) : (
            <a key={i.href} href={i.href} {...(isOutside(i.href) ? { target: "_blank", rel: "noopener" } : {})}>
              {i.label}
            </a>
          ),
        )}
      </nav>
    </footer>
  );
}
