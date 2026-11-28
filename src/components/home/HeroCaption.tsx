'use client';
// Names the clip the hero reel is showing. VideoReel keeps its position to itself, so this reads the reel's
// progress ticks (data-state on .reel-tick) from the hero it sits in. Until the reel starts, or when it stays on
// the poster, the first caption is the right one. Narrow upright phones play the single tall clip.

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { cn } from '@/lib/cn';

const NARROW_PORTRAIT = '(max-width: 767px) and (orientation: portrait)';

function subscribe(onChange: () => void) {
  const query = window.matchMedia(NARROW_PORTRAIT);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

type Props = {
  /** One caption per clip, in play order. */
  captions: readonly string[];
  /** Caption for the tall clip shown on upright phones. */
  portraitCaption: string;
  className?: string;
};

export function HeroCaption({ captions, portraitCaption, className }: Props) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [index, setIndex] = useState(0);
  const portrait = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(NARROW_PORTRAIT).matches,
    () => false,
  );

  useEffect(() => {
    const hero = ref.current?.closest('[data-home-hero]');
    if (!hero) return;
    const read = () => {
      const ticks = Array.from(hero.querySelectorAll<HTMLElement>('.reel-tick'));
      const current = ticks.findIndex((tick) => tick.dataset.state !== 'idle');
      if (current >= 0) setIndex(current);
    };
    const observer = new MutationObserver(read);
    observer.observe(hero, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-state'] });
    return () => observer.disconnect();
  }, []);

  const single = portrait || captions.length < 2;
  const text = portrait ? portraitCaption : (captions[index] ?? captions[0]);

  return (
    <p ref={ref} className={cn('flex items-center gap-3 text-[0.8125rem] text-sand/85', className)}>
      <span className="h-px w-6 shrink-0 bg-sun" aria-hidden="true" />
      {!single && (
        <span className="tabular-nums text-paper" aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
          <span className="text-paper/50"> / {String(captions.length).padStart(2, '0')}</span>
        </span>
      )}
      <span key={text} className="rise-in">
        {text}
      </span>
    </p>
  );
}
