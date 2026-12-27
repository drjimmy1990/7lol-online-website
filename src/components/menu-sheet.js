/* The header's menu on phones and tablets (site-nav.ts draws it). It imports nothing on purpose: the finished
 * documents (the office, the guide, the films' pages) take this file as it is, inside their page (dress-document.ts). */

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
    sheet.classList.toggle('is-open', v);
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
