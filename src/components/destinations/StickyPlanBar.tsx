'use client';
// Phone-only action bar that sits above the tab bar on a destination page.
// Usage: <StickyPlanBar afterId="destination-hero" untilId="destination-close" title={name} label={t('sticky.label')} action={t('sticky.action')} href="/plan-your-trip" />
// It appears once the hero has scrolled away and steps aside again when the closing band (which has the same links) is on screen.

import { useEffect, useState, type ComponentProps } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { buttonClass } from '@/components/ui/Button';
import { observe } from '@/components/motion/observe';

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

export function StickyPlanBar({ afterId, untilId, label, title, action, href }: Props) {
  const [heroVisible, setHeroVisible] = useState(true);
  const [closeVisible, setCloseVisible] = useState(false);

  useEffect(() => {
    const hero = document.getElementById(afterId);
    const close = document.getElementById(untilId);
    const stops: Array<() => void> = [];
    if (hero) stops.push(observe(hero, (entry) => setHeroVisible(entry.isIntersecting)));
    // Reached or passed: once the closing band has scrolled above the screen the bar must stay away from the footer.
    if (close) stops.push(observe(close, (entry) => setCloseVisible(entry.isIntersecting || entry.boundingClientRect.top < 0)));
    return () => stops.forEach((stop) => stop());
  }, [afterId, untilId]);

  const shown = !heroVisible && !closeVisible;

  return (
    <div
      className={cn(
        'fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] z-30 px-3 pb-2 transition-[transform,opacity] duration-500 ease-out-soft md:hidden',
        shown ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0',
      )}
      inert={!shown}
    >
      <Link
        href={href}
        className="flex min-h-14 items-center justify-between gap-4 rounded-[14px] border bg-deep/95 py-2 pl-4 pr-2 text-paper backdrop-blur hairline"
      >
        <span className="min-w-0">
          <span className="block text-[0.75rem] leading-tight text-mist">{label}</span>
          <span className="block truncate font-display text-[1.05rem] leading-tight">{title}</span>
        </span>
        <span className={buttonClass('primary', 'md', 'shrink-0 gap-1.5 px-4')}>
          {action}
          <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </span>
      </Link>
    </div>
  );
}
