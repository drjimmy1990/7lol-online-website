type Listen = (el: EventTarget, ev: string, fn: (e: never) => void, opts?: boolean | AddEventListenerOptions) => void;

export function goTo(target: Element, opts: { lenis: unknown; ScrollTrigger: unknown; duration?: number }): void;
/** Opens and closes the menu sheet (#mnav) from its button (.mbtn). Returns a reset that closes it. */
export function initMenu(opts: { on: Listen; lenis: { stop(): void; start(): void } | null }): () => void;
