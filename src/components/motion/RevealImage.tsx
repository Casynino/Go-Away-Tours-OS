'use client';
// A picture that wipes open with a clip-path mask and settles from 1.08 scale as it scrolls into view.
// Usage: <RevealImage className="aspect-[4/5] rounded-[14px]"><Photo name="kili-peak" fill sizes="…" /></RevealImage>

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { revealOnScroll } from './observe';

export type RevealImageProps = {
  /** Usually a <Photo fill />. The wrapper needs a size (an aspect ratio or a height) from className. */
  children: ReactNode;
  /** Side the mask opens from. */
  from?: 'bottom' | 'left' | 'right';
  delay?: number;
  className?: string;
};

export function RevealImage({ children, from = 'bottom', delay = 0, className }: RevealImageProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    return revealOnScroll(ref.current, 'data-reveal-image', '0px 0px -12% 0px');
  }, []);

  return (
    <div
      ref={ref}
      data-from={from}
      className={cn('reveal-image relative overflow-hidden', className)}
      style={{ '--reveal-delay': `${delay}ms` } as CSSProperties}
    >
      <div className="reveal-image-mask absolute inset-0">
        <div className="reveal-image-inner absolute inset-0">{children}</div>
      </div>
    </div>
  );
}
