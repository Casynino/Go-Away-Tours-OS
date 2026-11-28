'use client';
// Slow endless horizontal band (destination names, route names). The copy is hidden from screen readers.
// It can always be stopped: hover with a mouse, tap on a touch screen (tap again to resume), or Tab to it and
// press Space or Enter. Keyboard focus also holds it still.
// Usage: <Marquee duration={50}>{names.map((n) => <span key={n} className="mx-6 font-display text-3xl">{n}</span>)}</Marquee>

import { useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type MarqueeProps = {
  children: ReactNode;
  /** Seconds for one full loop. Slower reads calmer. */
  duration?: number;
  reverse?: boolean;
  /** Fade the band out at both edges. */
  fade?: boolean;
  className?: string;
};

export function Marquee({ children, duration = 48, reverse = false, fade = true, className }: MarqueeProps) {
  const [paused, setPaused] = useState(false);
  const style = { '--marquee-duration': `${duration}s` } as CSSProperties;
  return (
    // A link inside the band keeps its own click and key handling; anything else toggles the pause.
    <div
      className={cn('marquee', fade && 'marquee-fade', className)}
      data-reverse={reverse ? '' : undefined}
      data-paused={paused ? '' : undefined}
      style={style}
      tabIndex={0}
      onClick={(event) => {
        if (!(event.target as Element).closest('a, button')) setPaused((value) => !value);
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === ' ' || event.key === 'Enter') {
          event.preventDefault();
          setPaused((value) => !value);
        }
      }}
    >
      <div className="marquee-track">
        <div className="marquee-group">{children}</div>
        <div className="marquee-group" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}
