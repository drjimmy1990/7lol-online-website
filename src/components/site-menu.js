/* The jump to a section, and the header's menu (menu-sheet.js), for the pages that scroll on their own clock:
 * the journey (journey.js) and the project pages (work-kit.js). */
import { topOf } from './stick';

export { initMenu } from './menu-sheet';

/** Scroll to a section. */
export function goTo(target, { lenis, duration = 1.5 }) {
  const y = topOf(target);
  if (lenis) lenis.scrollTo(y, { duration, force: true });
  else scrollTo({ top: y, behavior: 'auto' });
}
