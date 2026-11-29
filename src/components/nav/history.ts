'use client';

// So that "Back" always works. The pages visited in this tab are remembered; Back returns to the one before,
// or, when there is none (a link opened straight from WhatsApp), goes to the page's parent.

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

const KEY = 'goaway.trail';

function read(): string[] {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

/** Mount once in a layout. */
export function useTrail() {
  const pathname = usePathname();
  useEffect(() => {
    const trail = read();
    if (trail.at(-1) === pathname) return;
    if (trail.at(-2) === pathname) trail.pop();
    else trail.push(pathname);
    try {
      sessionStorage.setItem(KEY, JSON.stringify(trail.slice(-60)));
    } catch {
      // A private window: Back falls back to the parent page.
    }
  }, [pathname]);
}

type Router = { back(): void; replace(href: string): void };

export function goBack(router: Router, parent: string) {
  if (read().length > 1) router.back();
  else router.replace(parent);
}

/** For a link that names where it goes back to: uses history when that is where the visitor came from. */
export function goBackTo(router: Router, href: string) {
  const previous = read().at(-2);
  if (previous && previous === href.split('?')[0]) router.back();
  else router.replace(href);
}

/**
 * While `open`, a menu or panel owns one step of history, so the phone's Back button closes it instead of
 * leaving the page.
 *
 * A link inside the panel must call `leave()` and then `router.replace`, so that step becomes the new page.
 */
export function useBackToClose(open: boolean, close: () => void) {
  const closeRef = useRef(close);
  const pending = useRef<number | null>(null);
  const marker = useRef('');
  useEffect(() => {
    closeRef.current = close;
  });

  useEffect(() => {
    if (!open) return;
    // Re-run straight after a clean-up (development double mount): keep the step already there.
    if (pending.current !== null) {
      window.clearTimeout(pending.current);
      pending.current = null;
    } else {
      marker.current = Math.random().toString(36).slice(2);
      window.history.pushState({ ...window.history.state, layer: marker.current }, '');
    }
    const onPop = () => closeRef.current();
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      pending.current = window.setTimeout(() => {
        pending.current = null;
        // Closed by its own button: give the step back. After a link or Back there is nothing to give.
        if (marker.current && window.history.state?.layer === marker.current) window.history.back();
      }, 0);
    };
  }, [open]);

  return {
    leave() {
      marker.current = '';
    },
  };
}

/** The address of a plain click on a link to another page of this site, or null for anything else. */
export function internalLink(event: { target: EventTarget | null; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; button: number }): string | null {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return null;
  const anchor = event.target instanceof Element ? event.target.closest('a') : null;
  if (!anchor || anchor.target === '_blank') return null;
  const url = new URL(anchor.href, window.location.href);
  return url.origin === window.location.origin ? url.pathname + url.search + url.hash : null;
}
