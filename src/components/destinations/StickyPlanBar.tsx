'use client';
// Phone-only action bar fixed to the bottom edge of a destination page: the place on the left, the main button on the right.
// Usage: <StickyPlanBar afterId="destination-hero" untilId="destination-close" title={name} label={t('sticky.label')} action={t('sticky.action')} href="/plan-your-trip" />
// It appears once the hero has scrolled away and steps aside again when the closing band (which has the same links) is on screen.

import { useEffect, useState, type ComponentProps } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { buttonClass } from '@/components/ui/Button';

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
        'fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-paper/95 text-ink shadow-[0_-10px_30px_-18px_rgb(13_31_31/0.35)] backdrop-blur-md transition-[transform,opacity] duration-500 ease-out-soft md:hidden',
        shown ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-full opacity-0',
      )}
      inert={!shown}
    >
      <div className="flex items-center justify-between gap-4 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-2.5">
        <p className="min-w-0">
          <span className="block text-[0.78rem] leading-tight text-ink/65">{label}</span>
          <span className="mt-0.5 block truncate font-display text-[1.1rem] leading-tight">{title}</span>
        </p>
        <Link href={href} className={buttonClass('primary', 'md', 'shrink-0 gap-1.5 !rounded-full')}>
          {action}
          <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
