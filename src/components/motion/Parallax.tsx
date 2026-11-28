'use client';
// Gentle vertical drift on scroll for a decorative layer (a photo behind a band, a script note, a contour motif).
// Usage: <Parallax speed={0.12} className="absolute inset-0">…</Parallax>. Keep speed between -0.3 and 0.3.

import { useEffect, useRef, type ReactNode } from 'react';
import { observe, prefersReducedMotion } from './observe';

export type ParallaxProps = {
  children: ReactNode;
  /** Fraction of the scroll distance the layer moves. Negative moves against the scroll. */
  speed?: number;
  className?: string;
};

export function Parallax({ children, speed = 0.12, className }: ParallaxProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    let frame = 0;
    let listening = false;

    const update = () => {
      frame = 0;
      const parent = el.parentElement ?? el;
      const rect = parent.getBoundingClientRect();
      const offset = rect.top + rect.height / 2 - window.innerHeight / 2;
      el.style.transform = `translate3d(0, ${(-offset * speed).toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const listen = (on: boolean) => {
      if (on === listening) return;
      listening = on;
      if (on) {
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll, { passive: true });
        onScroll();
      } else {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
      }
    };

    // Only follow the scroll while the layer is near the screen.
    const stop = observe(el.parentElement ?? el, (entry) => listen(entry.isIntersecting), { rootMargin: '20% 0px 20% 0px' });

    return () => {
      stop();
      listen(false);
      if (frame) cancelAnimationFrame(frame);
      el.style.transform = '';
    };
  }, [speed]);

  return (
    <div ref={ref} className={className} style={{ willChange: 'transform' }}>
      {children}
    </div>
  );
}
