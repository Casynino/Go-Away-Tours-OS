'use client';
// The action bar of a tour page on phones and tablets: price on the left, the main button on the right,
// fixed to the very bottom of the screen. It is there from the start (so it works without JavaScript) and
// slides away at the closing band, so it never covers that band or the footer.

import { useSyncExternalStore, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import styles from './tours.module.css';

function subscribe(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true });
  window.addEventListener('resize', onChange, { passive: true });
  return () => {
    window.removeEventListener('scroll', onChange);
    window.removeEventListener('resize', onChange);
  };
}

const never = () => false;

type Props = { /** id of an element near the end of the page; the bar leaves once it comes on screen. */ endId: string; children: ReactNode };

export function ActionBar({ endId, children }: Props) {
  const done = useSyncExternalStore(
    subscribe,
    () => {
      const end = document.getElementById(endId);
      return Boolean(end) && end!.getBoundingClientRect().top < window.innerHeight;
    },
    never,
  );

  return (
    <div
      data-action-bar
      inert={done}
      className={cn(
        styles.actionBar,
        'fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-paper/95 text-ink shadow-[0_-12px_32px_-20px_rgb(13_31_31/0.4)] backdrop-blur-md transition-[transform,opacity] duration-500 ease-out-soft xl:hidden',
        done ? 'pointer-events-none translate-y-full opacity-0' : 'translate-y-0 opacity-100',
      )}
    >
      <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 pb-[max(0.625rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-2.5 md:px-6">
        {children}
      </div>
    </div>
  );
}
