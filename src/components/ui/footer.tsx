import Link from "next/link";

/* The office and the guide are finished documents and the homepage has its own root layout: going to any of them
   is a full page load, so they are plain links. */
/* eslint-disable @next/next/no-html-link-for-pages */

/** Footer for the regular pages; matches the homepage footer. */
export function SiteFooter() {
  return (
    <footer className="site-ftr">
      <div>© {new Date().getFullYear()} حلول أونلاين — سيستمات ومواقع وتطبيقات بتشتغل لوحدها.</div>
      <nav aria-label="روابط الموقع">
        <a href="/office">المكتب</a>
        <a href="/guide">الدليل</a>
        <Link href="/lab">الشروحات</Link>
        <a href="/#act-work">شغلنا</a>
        <Link href="/about">عننا</Link>
        <Link href="/start">ابدأ</Link>
        <a href="#call">كلّمنا</a>
        <Link href="/privacy">الخصوصية</Link>
        <Link href="/terms">الشروط</Link>
      </nav>
    </footer>
  );
}
