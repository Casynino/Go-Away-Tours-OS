'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { PHOTOS, type PhotoName } from '@/lib/media';

/**
 * The picture behind the public site: real photographs of Tanzania, fixed behind the page and seen in the gaps
 * between the ivory sheets. The photograph drifts slowly on its own, and it changes as the page is read, so a long
 * page passes from the mountain in the morning to the coast at dusk.
 *
 * (An earlier drawn landscape was dropped on 29 Nov 2026: beside real photos and video it read as a cartoon.)
 *
 * Only the photograph on screen and its neighbours are mounted, so a page loads one or two images, not all of them.
 */
const SCENES: PhotoName[] = [
  'kili-forest',
  'giraffes-balloon',
  'zebras-plain',
  'elephants-river',
  'serengeti-acacia-sunset',
  'dhow-silhouette',
];

export function LivingBackdrop() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      setActive(Math.min(SCENES.length - 1, Math.floor(progress * SCENES.length)));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  return (
    <div id="living-backdrop" aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-night">
      {SCENES.map((name, index) =>
        Math.abs(index - active) <= 1 ? (
          <div
            key={name}
            className={`absolute inset-0 transition-opacity duration-[1400ms] ease-out ${index === active ? 'opacity-100' : 'opacity-0'}`}
          >
            <Image src={PHOTOS[name].src} alt="" fill sizes="100vw" quality={60} className="backdrop-drift object-cover" />
          </div>
        ) : null,
      )}
      {/* A light veil so labels and sheets sit comfortably on any photograph. */}
      <div className="absolute inset-0 bg-gradient-to-b from-night/20 via-night/5 to-night/30" />
    </div>
  );
}
