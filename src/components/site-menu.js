/* The header's menu on phones and tablets (site-nav.ts draws it), and the jump to a section.
 * Shared by the homepage (journey.js) and every other page (work-kit.js). */

/** Scroll to a section. A pinned section is measured by its trigger: once the reader is past it,
 * the element itself sits at the end of its pin, and scrolling to it would land there. */
export function goTo(target, { lenis, ScrollTrigger, duration = 1.5 }) {
  const st = ScrollTrigger.getAll().find((s) => s.pin && s.trigger === target);
  const y = st ? st.start + 2 : target.getBoundingClientRect().top + scrollY;
  if (lenis) lenis.scrollTo(y, { duration, force: true });
  else scrollTo({ top: y, behavior: 'auto' });
}

/** Opens and closes the menu sheet. `on` registers listeners with the page's teardown. Returns a reset for teardown. */
export function initMenu({ on, lenis }) {
  const btn = document.querySelector('.mbtn'), sheet = document.getElementById('mnav'), hdr = document.querySelector('.hdr');
  if (!btn || !sheet) return () => {};
  let open = false;
  const behind = () => [...sheet.parentElement.children].filter((el) => el !== sheet && el !== hdr && el.tagName !== 'SCRIPT');
  const set = (v, refocus) => {
    if (open === v) return;
    open = v;
    btn.setAttribute('aria-expanded', String(v));
    btn.setAttribute('aria-label', v ? 'اقفل القائمة' : 'القائمة');
    sheet.classList.toggle('open', v);
    sheet.toggleAttribute('inert', !v);
    behind().forEach((el) => el.toggleAttribute('inert', v));
    document.documentElement.classList.toggle('menu-open', v);
    if (lenis && v) lenis.stop();
    else if (lenis) lenis.start();
    if (v) sheet.querySelector('a')?.focus({ preventScroll: true });
    else if (refocus) btn.focus({ preventScroll: true });
  };
  on(btn, 'click', () => set(!open, true));
  // capture: the sheet closes (and the page can scroll again) before the link's own jump runs
  on(sheet, 'click', (e) => { if (e.target.closest('a')) set(false, false); }, true);
  on(document, 'keydown', (e) => { if (e.key === 'Escape' && open) set(false, true); });
  on(window, 'resize', () => { if (open && innerWidth > 900) set(false, false); });
  return () => set(false, false);
}
