import Link from "next/link";

/** Footer for the regular pages; matches the homepage footer. */
export function SiteFooter() {
  return (
    <footer className="site-ftr">
      <div>© {new Date().getFullYear()} حلول أونلاين — سيستمات ومواقع وتطبيقات بتشتغل لوحدها.</div>
      <nav aria-label="روابط الموقع">
        <a href="/#act-work">الشغل</a>
        <Link href="/lab">الشروحات</Link>
        <Link href="/about">عننا</Link>
        <Link href="/start">ابدأ</Link>
        <a href="#call">كلّمنا</a>
        <Link href="/privacy">الخصوصية</Link>
        <Link href="/terms">الشروط</Link>
      </nav>
    </footer>
  );
}
