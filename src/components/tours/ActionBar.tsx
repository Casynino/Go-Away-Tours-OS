'use client';
// Phone-only bar with the main action, fixed just above the tab bar. It slides in once the hero (which has the
// same button) has scrolled away, and leaves again at the closing band so it never covers the footer.

import { useSyncExternalStore, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

function subscribe(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true });
  window.addEventListener('resize', onChange, { passive: true });
  return () => {
    window.removeEventListener('scroll', onChange);
    window.removeEventListener('resize', onChange);
  };
}

const never = () => false;

type Props = { /** id of an element near the end of the page; the bar hides once it comes on screen. */ endId: string; children: ReactNode };

export function ActionBar({ endId, children }: Props) {
  const shown = useSyncExternalStore(
    subscribe,
    () => {
      if (window.scrollY < window.innerHeight * 0.6) return false;
      const end = document.getElementById(endId);
      return !end || end.getBoundingClientRect().top > window.innerHeight;
    },
    never,
  );

  return (
    <div
      inert={!shown}
      className={cn(
        'fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] z-30 border-t border-mist/15 bg-deep/95 text-paper backdrop-blur-md transition-[transform,opacity] duration-500 ease-out-soft md:hidden',
        shown ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0',
      )}
    >
      <div className="flex items-center justify-between gap-4 px-safe py-2.5">{children}</div>
    </div>
  );
}
