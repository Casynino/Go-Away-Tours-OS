import { getTranslations } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { PhotoName } from '@/lib/media';
import { cn } from '@/lib/cn';
import { Photo } from '@/components/media/Photo';
import { ROUTES } from './nav';
import { NudgeArrow } from '@/components/site/NudgeArrow';

type Props = {
  photo?: PhotoName;
  /** Text overrides; the defaults come from messages (common.quoteBand). */
  eyebrow?: string;
  title?: string;
  intro?: string;
  /** Kept for older calls. */
  note?: string;
  /** Opens the quote form for one tour: /request-quote?tour=<slug>. */
  tourSlug?: string;
  className?: string;
};

/** The closing call to action of a page: one small glass panel with a photograph and the two ways to start a trip. */
export async function QuoteBand({ photo = 'giraffe-golden', eyebrow, title, intro, tourSlug, className }: Props) {
  const t = await getTranslations('common.quoteBand');

  const actions = [
    { href: ROUTES.plan as string, title: t('planTitle'), hint: t('planHint'), primary: true },
    {
      href: tourSlug ? `${ROUTES.requestQuote}?tour=${encodeURIComponent(tourSlug)}` : ROUTES.requestQuote,
      title: t('quoteTitle'),
      hint: t('quoteHint'),
      primary: false,
    },
  ];

  return (
    <section data-surface="dark" className={cn('group/section py-9 md:py-12', className)}>
      <div className="column">
        <div className="glass grid gap-5 p-4 sm:p-5 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:gap-7">
          <div className="relative min-h-40 overflow-hidden rounded-[10px] md:min-h-56">
            <Photo name={photo} fill sizes="(min-width: 768px) 26rem, 100vw" className="object-cover" />
          </div>
          <div className="flex flex-col justify-center">
            <p className="text-[0.8125rem] font-medium text-sun">{eyebrow ?? t('eyebrow')}</p>
            <h2 className="mt-1.5 font-display text-[1.6rem] leading-[1.1] text-paper sm:text-[1.9rem]">{title ?? t('title')}</h2>
            <p className="mt-2 max-w-md text-[0.9375rem] leading-relaxed text-mist">{intro ?? t('intro')}</p>
            <ul className="mt-4 divide-y divide-white/10 border-y border-white/10">
              {actions.map((action) => (
                <li key={action.href}>
                  <Link href={action.href} className="group/row flex min-h-14 items-center justify-between gap-4 py-2.5">
                    <span className="min-w-0">
                      <span className={cn('block text-[0.9375rem] font-semibold leading-snug', action.primary ? 'text-sun' : 'text-paper')}>{action.title}</span>
                      <span className="mt-0.5 block text-[0.8125rem] leading-snug text-mist">{action.hint}</span>
                    </span>
                    {action.primary ? (
                      <NudgeArrow className="text-sun" />
                    ) : (
                      <ArrowRight aria-hidden className="size-4 shrink-0 text-paper transition-transform duration-300 group-hover/row:translate-x-1" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
