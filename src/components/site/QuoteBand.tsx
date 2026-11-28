import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { PHOTOS, type PhotoName } from '@/lib/media';
import { cn } from '@/lib/cn';
import { ROUTES } from './nav';

type Props = {
  photo?: PhotoName;
  /** Text overrides; the defaults come from messages (common.quoteBand). */
  eyebrow?: string;
  title?: string;
  intro?: string;
  note?: string;
  /** Opens the quote form for one tour: /request-quote?tour=<slug>. */
  tourSlug?: string;
  className?: string;
};

/** The closing band of a page: a full-bleed photograph with the two ways to start a trip. */
export async function QuoteBand({ photo = 'giraffe-golden', eyebrow, title, intro, note, tourSlug, className }: Props) {
  const t = await getTranslations('common.quoteBand');
  const image = PHOTOS[photo];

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
    <section className={cn('relative isolate overflow-clip bg-night text-paper', className)}>
      <Image
        src={image.src}
        alt={image.alt}
        fill
        sizes="100vw"
        quality={60}
        className="-z-20 object-cover motion-safe:animate-[site-slow-zoom_30s_ease-in-out_infinite_alternate]"
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-night via-night/60 to-night/25" />

      <div className="mx-auto grid max-w-7xl gap-x-8 gap-y-9 px-safe pb-12 pt-32 md:pb-16 md:pt-44 lg:grid-cols-12 lg:items-end lg:px-10 lg:pb-20 lg:pt-56">
        <div className="lg:col-span-7">
          <p className="eyebrow mb-4">{eyebrow ?? t('eyebrow')}</p>
          <h2 className="max-w-[16ch] text-[clamp(2.2rem,5.4vw,4.25rem)] leading-[1.02]">{title ?? t('title')}</h2>
          <p className="mt-5 max-w-xl text-[1.0625rem] leading-relaxed text-sand/90">{intro ?? t('intro')}</p>
          <p className="mt-4 inline-block -rotate-2 font-script text-[1.7rem] leading-none text-sun">{note ?? t('note')}</p>
        </div>

        <ul className="border-t border-paper/25 lg:col-span-5 lg:col-start-8">
          {actions.map((action) => (
            <li key={action.href} className="border-b border-paper/25">
              <Link href={action.href} className="group/row flex items-center justify-between gap-5 py-5">
                <span>
                  <span className="block font-display text-[1.6rem] leading-tight">{action.title}</span>
                  <span className="mt-1 block text-[0.95rem] leading-snug text-sand/85">{action.hint}</span>
                </span>
                <span
                  aria-hidden
                  className={cn(
                    'flex size-12 shrink-0 items-center justify-center rounded-[10px] transition-colors',
                    action.primary
                      ? 'bg-sun text-night group-hover/row:bg-paper'
                      : 'border border-paper/40 text-paper group-hover/row:border-paper group-hover/row:bg-paper/10',
                  )}
                >
                  <ArrowRight className="size-5 transition-transform duration-300 group-hover/row:translate-x-1" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
