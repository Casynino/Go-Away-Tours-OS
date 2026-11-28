'use client';

import { useEffect, useRef } from 'react';

/**
 * Desktop only: lets the scene lean a few pixels with the pointer, far layers less than near ones.
 * Each layer carries data-depth (its travel in px). Uses the `translate` property so it never fights
 * the CSS animations, which run on `transform`. Does nothing on touch devices or with reduced motion.
 */
export function ScenePointer() {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = ref.current?.closest('.scene');
    if (!root) return;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!fine.matches || still.matches) return;

    const layers = Array.from(root.querySelectorAll<HTMLElement>('[data-depth]')).map((el) => ({
      el,
      depth: Number(el.dataset.depth) || 0,
    }));
    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let frame = 0;

    const tick = () => {
      x += (targetX - x) * 0.06;
      y += (targetY - y) * 0.06;
      for (const { el, depth } of layers) {
        el.style.translate = `${(-x * depth).toFixed(2)}px ${(-y * depth * 0.35).toFixed(2)}px`;
      }
      const settled = Math.abs(targetX - x) < 0.002 && Math.abs(targetY - y) < 0.002;
      frame = settled ? 0 : requestAnimationFrame(tick);
    };
    const onMove = (event: PointerEvent) => {
      targetX = (event.clientX / window.innerWidth - 0.5) * 2;
      targetY = (event.clientY / window.innerHeight - 0.5) * 2;
      if (!frame) frame = requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      if (frame) cancelAnimationFrame(frame);
      for (const { el } of layers) el.style.translate = '';
    };
  }, []);

  return <span ref={ref} hidden />;
}
