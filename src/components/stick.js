/* Scenes that stay on screen while the page scrolls past them, held by the browser (position: sticky)
 * and not by script. Shared by the homepage (journey.js) and the project pages (work-kit.js).
 *
 * Two things a phone does made the scripted pins jump. It scrolls on its own thread, so a pin switched
 * on by script always lands a little late. And its address bar hides and shows mid-scroll, which changes
 * innerHeight: a page measured in innerHeight grew by more than a screen under the visitor's finger.
 * So every length here is in svh (the screen with the bar showing), which the bar never changes.
 */

/**
 * Gives `el` (one screen tall) a track to stay on. `extra` is how far the page scrolls while it is held,
 * as a CSS length that must not depend on the address bar: '360svh', 'max(200px, 27svh)'.
 * Returns the track, the length to give ScrollTrigger as `end`, and a function that takes the track away.
 */
export function stick(el, extra) {
  const track = document.createElement('div');
  track.className = 'stick-track';
  track.style.cssText = `position:relative;height:calc(100svh + ${extra})`;
  el.before(track);
  track.append(el);
  const { position, top } = el.style;
  Object.assign(el.style, { position: 'sticky', top: '0' });
  return {
    track,
    end: () => '+=' + (track.offsetHeight - el.offsetHeight),
    release() { Object.assign(el.style, { position, top }); if (track.parentNode) track.replaceWith(el); },
  };
}

/** Where a section starts on the page. A held section is measured by its track: the section itself moves along it.
 * 2px in, so its trigger counts as entered. */
export function topOf(el) {
  const track = el.closest('.stick-track');
  return (track || el).getBoundingClientRect().top + scrollY + (track ? 2 : 0);
}

/** Calls `fn` when the page's real size changes: its width, or the height of the screen with the address bar
 * showing. A bar that hides or shows is not a change. Returns a function that stops it. */
export function onPageResize(fn) {
  const probe = document.createElement('div');
  probe.setAttribute('aria-hidden', 'true');
  probe.style.cssText = 'position:fixed;inset-inline:0;top:0;height:100svh;visibility:hidden;pointer-events:none;z-index:-1';
  document.body.append(probe);
  let first = true;
  const ro = new ResizeObserver(() => { if (first) first = false; else fn(); });
  ro.observe(probe);
  return () => { ro.disconnect(); probe.remove(); };
}
