'use client';
// Phone-only action bar fixed to the bottom edge of a destination page: a slim dark strip with the place on the left
// and the one small button on the right.
// Usage: <StickyPlanBar afterId="destination-hero" untilId="destination-close" title={name} label={t('sticky.label')} action={t('sticky.action')} href="/plan-your-trip" />
// It appears once the hero has scrolled away and steps aside again when the closing band (which has the same links) is on screen.

import { useEffect, useState, type ComponentProps } from 'react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { NudgeArrow } from '@/components/site/NudgeArrow';

type Props = {
  /** id of the element that must have left the screen before the bar shows. */
  afterId: string;
  /** id of the element that hides the bar again once it is reached (and for the rest of the page below it). */
  untilId: string;
  label: string;
  title: string;
  action: string;
  href: ComponentProps<typeof Link>['href'];
};

/** Height of the site header on phones: the hero counts as gone once only this much of it is left. */
const HEADER = 56;

export function StickyPlanBar({ afterId, untilId, label, title, action, href }: Props) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const hero = document.getElementById(afterId);
    const close = document.getElementById(untilId);
    const phone = window.matchMedia('(max-width: 47.99rem)');
    let frame = 0;

    // Measured on scroll (once per frame) and not with an observer: an observer says nothing when the page jumps
    // from one place where neither marker is on screen to another, for example from the footer back to a section.
    const measure = () => {
      frame = 0;
      if (!phone.matches) return setShown(false);
      const pastHero = hero ? hero.getBoundingClientRect().bottom <= HEADER : true;
      const beforeClose = close ? close.getBoundingClientRect().top >= window.innerHeight : true;
      setShown(pastHero && beforeClose);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    queue();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    phone.addEventListener('change', queue);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      phone.removeEventListener('change', queue);
    };
  }, [afterId, untilId]);

  return (
    <div
      data-action-bar
      className={cn(
        'fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-night/85 text-paper backdrop-blur-md transition-[transform,opacity] duration-500 ease-out-soft md:hidden',
        shown ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0',
      )}
      inert={!shown}
    >
      <div className="flex items-center justify-between gap-4 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))] pl-[max(1.25rem,env(safe-area-inset-left))] pr-[max(1.25rem,env(safe-area-inset-right))] pt-2">
        <p className="min-w-0">
          <span className="block text-xs leading-tight text-mist">{label}</span>
          <span className="mt-0.5 block truncate font-display text-[1.0625rem] leading-tight text-paper">{title}</span>
        </p>
        <Link
          href={href}
          className="cta shrink-0"
        >
          {action}
          <NudgeArrow />
        </Link>
      </div>
    </div>
  );
}
