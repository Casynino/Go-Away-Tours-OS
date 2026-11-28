'use client';

import { useSyncExternalStore, type ReactNode } from 'react';

function subscribe(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true });
  return () => window.removeEventListener('scroll', onChange);
}
const isScrolled = () => window.scrollY > 16;
const notScrolled = () => false;

/**
 * The fixed bar itself. Clear over a hero, then a solid night bar with a hairline once the page moves
 * (or while the "More" panel is open, so the panel never hangs under a see-through bar).
 */
export function HeaderFrame({ children }: { children: ReactNode }) {
  const scrolled = useSyncExternalStore(subscribe, isScrolled, notScrolled);
  return (
    <header
      data-scrolled={scrolled}
      className="group/header fixed inset-x-0 top-0 z-40 border-b border-transparent pt-safe transition-colors duration-300 data-[scrolled=true]:border-mist/15 data-[scrolled=true]:bg-night/95 data-[scrolled=true]:backdrop-blur-md has-[[data-more-open=true]]:border-mist/15 has-[[data-more-open=true]]:bg-night"
    >
      {/* Soft shade so the logo and links stay readable on a bright photo. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[150%] bg-linear-to-b from-night/75 to-transparent transition-opacity duration-300 group-data-[scrolled=true]/header:opacity-0 group-has-[[data-more-open=true]]/header:opacity-0"
      />
      {children}
    </header>
  );
}
