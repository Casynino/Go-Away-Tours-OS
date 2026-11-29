'use client';

import { useEffect, useRef } from 'react';
import { Link } from '@/i18n/navigation';
import { Photo } from '@/components/media/Photo';
import styles from './TripLine.module.css';

export type TripTag = { href: string; title: string; image: string | null; alt: string; chip: string; sub: string };

/**
 * The featured trips in a row that drifts sideways across the whole screen, forever. It keeps moving under the
 * pointer; it only waits while someone presses, touches, scrolls it by hand or tabs into it. With reduced motion it
 * is a plain row that scrolls by hand. The cards are the same plain cards as everywhere else.
 *
 * The list is rendered twice so the drift can loop without a seam; the second copy is hidden from assistive
 * technology and from the keyboard.
 */
export function TripLine({ items, label }: { items: TripTag[]; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const held = useRef(false);

  useEffect(() => {
    const el = box.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf = 0;
    let last = 0;
    let pos = el.scrollLeft;
    let visible = false;
    let release = 0;

    const step = (time: number) => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(50, time - (last || time));
      last = time;
      if (!visible || document.hidden) return;
      if (held.current) {
        pos = el.scrollLeft; // follow the hand, so the drift picks up from where it was left
        return;
      }
      const half = el.scrollWidth / 2;
      pos += dt * 0.045; // about 45px a second: clearly moving, still easy to read
      if (pos >= half) pos -= half;
      el.scrollLeft = pos;
    };

    const hold = () => {
      window.clearTimeout(release);
      held.current = true;
    };
    const letGo = () => {
      window.clearTimeout(release);
      release = window.setTimeout(() => (held.current = false), 900);
    };
    // Scrolling the row by hand (trackpad) hands control over for a moment, then the drift carries on.
    const nudge = () => {
      hold();
      letGo();
    };
    const watch = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting), { rootMargin: '80px' });
    watch.observe(el);

    el.addEventListener('pointerdown', hold);
    window.addEventListener('pointerup', letGo);
    el.addEventListener('wheel', nudge, { passive: true });
    el.addEventListener('touchstart', hold, { passive: true });
    el.addEventListener('touchend', letGo, { passive: true });
    el.addEventListener('focusin', hold);
    el.addEventListener('focusout', letGo);
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(release);
      watch.disconnect();
      el.removeEventListener('pointerdown', hold);
      window.removeEventListener('pointerup', letGo);
      el.removeEventListener('wheel', nudge);
      el.removeEventListener('touchstart', hold);
      el.removeEventListener('touchend', letGo);
      el.removeEventListener('focusin', hold);
      el.removeEventListener('focusout', letGo);
    };
  }, []);

  const count = items.length;

  return (
    <div className={styles.wrap}>
      <div ref={box} role="list" aria-label={label} className={styles.track}>
        {[...items, ...items].map((item, index) => {
          const copy = index >= count;
          return (
            <div
              key={`${item.href}-${index}`}
              role="listitem"
              aria-hidden={copy || undefined}
              className={styles.tag}
            >
              <Link
                href={item.href}
                tabIndex={copy ? -1 : undefined}
                className="group relative isolate flex h-[19rem] flex-col justify-end overflow-hidden rounded-[14px] p-4 ring-1 ring-white/15 sm:h-[20.5rem] xl:h-[22.5rem]"
              >
                {item.image ? (
                  <Photo src={item.image} alt={item.alt} fill sizes="17rem" className="-z-20 object-cover transition-transform duration-700 group-hover:scale-[1.06]" />
                ) : (
                  <span aria-hidden className="absolute inset-0 -z-20 bg-forest" />
                )}
                <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night/90 via-night/20 to-transparent" />
                <span className="absolute left-3 top-3 rounded-full bg-night/60 px-2.5 py-1 text-[0.6875rem] font-semibold text-paper backdrop-blur-sm">{item.chip}</span>
                <span className="font-display text-[1.25rem] leading-[1.12] text-paper">{item.title}</span>
                {item.sub && <span className="mt-1.5 truncate text-xs text-mist">{item.sub}</span>}
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
