'use client';
// Fade-and-rise when scrolled into view. Stagger siblings with `delay` (ms).
// Usage: <Reveal as="li" delay={120}>…</Reveal>. Above-the-fold content should use the CSS `rise-in` utility instead.

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { revealOnScroll } from './observe';

type Tag = 'div' | 'section' | 'article' | 'header' | 'footer' | 'figure' | 'ul' | 'ol' | 'li' | 'p' | 'span' | 'h2' | 'h3';

export type RevealProps = {
  children: ReactNode;
  as?: Tag;
  /** Delay in milliseconds, for staggering siblings. */
  delay?: number;
  /** Distance travelled in pixels. */
  y?: number;
  className?: string;
  id?: string;
};

export function Reveal({ children, as = 'div', delay = 0, y = 18, className, id }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    return revealOnScroll(ref.current, 'data-reveal');
  }, []);

  // Every allowed tag renders an HTMLElement; the cast only keeps the ref type simple.
  const Component = as as 'div';
  const style = { '--reveal-delay': `${delay}ms`, '--reveal-y': `${y}px` } as CSSProperties;

  return (
    <Component ref={ref} id={id} className={className} style={style}>
      {children}
    </Component>
  );
}
