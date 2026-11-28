'use client';
// A hairline at the top of the screen that fills as the article is read. Decorative, so it is hidden from
// assistive technology. Only `transform` changes, once per animation frame.
// Usage: <ReadingProgress targetId="guide-body" />

import { useEffect, useRef } from 'react';

export function ReadingProgress({ targetId }: { targetId: string }) {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const target = document.getElementById(targetId);
    const el = bar.current;
    if (!target || !el) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = target.getBoundingClientRect();
      // 0 when the article's top reaches mid-screen, 1 when its end does.
      const done = (window.innerHeight * 0.5 - rect.top) / Math.max(rect.height, 1);
      el.style.transform = `scaleX(${Math.min(1, Math.max(0, done)).toFixed(4)})`;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [targetId]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px]">
      {/* Inline transform, not the scale-x utility: Tailwind 4 writes that one to the separate `scale` property. */}
      <div ref={bar} className="h-full origin-left bg-sun" style={{ transform: 'scaleX(0)' }} />
    </div>
  );
}
