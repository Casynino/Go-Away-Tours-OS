// Shared IntersectionObserver for the motion kit: one observer per option set, many elements.
// Usage: const stop = observe(el, (entry) => { ... }, { rootMargin: '0px 0px -10% 0px' }); call stop() on cleanup.

type Handler = (entry: IntersectionObserverEntry) => void;
export type ObserveOptions = { rootMargin?: string; threshold?: number };

type Pool = { observer: IntersectionObserver; handlers: Map<Element, Handler> };
const pools = new Map<string, Pool>();

export function observe(el: Element, handler: Handler, options: ObserveOptions = {}): () => void {
  if (typeof IntersectionObserver === 'undefined') return () => {};
  const rootMargin = options.rootMargin ?? '0px';
  const threshold = options.threshold ?? 0;
  const key = `${rootMargin}|${threshold}`;

  let pool = pools.get(key);
  if (!pool) {
    const handlers = new Map<Element, Handler>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) handlers.get(entry.target)?.(entry);
      },
      { rootMargin, threshold },
    );
    pool = { observer, handlers };
    pools.set(key, pool);
  }

  const current = pool;
  current.handlers.set(el, handler);
  current.observer.observe(el);

  return () => {
    current.handlers.delete(el);
    current.observer.unobserve(el);
    if (current.handlers.size === 0) {
      current.observer.disconnect();
      pools.delete(key);
    }
  };
}

/** True when the visitor asked the system for less motion. Safe on the server (returns false). */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Scroll-in helper used by Reveal, RevealImage and the map.
 * The element is rendered visible. Only when it is still below the fold at mount do we hide it
 * (data attribute = "pending") and show it ("in") once it scrolls into view. So nothing is ever
 * hidden without JS, with reduced motion, or when it is already on screen.
 */
export function revealOnScroll(el: HTMLElement, attribute: string, rootMargin = '0px 0px -8% 0px'): () => void {
  if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return () => {};
  if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return () => {};

  el.setAttribute(attribute, 'pending');
  let stop: () => void = () => {};
  stop = observe(
    el,
    (entry) => {
      if (!entry.isIntersecting) return;
      el.setAttribute(attribute, 'in');
      stop();
    },
    { rootMargin },
  );
  return () => {
    stop();
    el.removeAttribute(attribute);
  };
}
