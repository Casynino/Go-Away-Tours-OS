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

/**
 * The closing call to action of a page: one large rounded photograph, framed like the hero, with the two
 * ways to start a trip on an ivory card. The picture is darkened only where the words stand.
 */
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
    <section data-surface="dark" className={cn('group/section gutter-x gutter-t', className)}>
      <div className="relative isolate mx-auto max-w-[110rem] overflow-hidden rounded-[24px] bg-deep text-paper shadow-card-lg [transform:translateZ(0)] md:rounded-sheet lg:rounded-[32px]">
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes="100vw"
          quality={60}
          className="-z-20 object-cover motion-safe:animate-[site-slow-zoom_30s_ease-in-out_infinite_alternate]"
        />
        <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-night/90 via-night/45 via-[52%] to-transparent" />
        <div aria-hidden className="absolute inset-0 -z-10 hidden bg-linear-to-r from-night/45 to-transparent to-[60%] lg:block" />

        <div className="mx-auto grid max-w-7xl gap-x-10 gap-y-6 px-4 pb-4 pt-40 md:pb-6 md:pt-52 lg:grid-cols-12 lg:items-end lg:px-10 lg:pb-10 lg:pt-56">
          <div className="lg:col-span-6 lg:pb-2">
            <p className="eyebrow mb-3 !text-paper/90">{eyebrow ?? t('eyebrow')}</p>
            <h2 className="max-w-[16ch] text-[clamp(1.9rem,4.6vw,3.6rem)] leading-[1.04]">{title ?? t('title')}</h2>
            <p className="mt-3 max-w-xl leading-relaxed text-paper/90 md:mt-4 md:text-[1.0625rem]">{intro ?? t('intro')}</p>
            <p className="mt-3 hidden -rotate-2 font-script text-[1.6rem] leading-none text-sun md:inline-block">{note ?? t('note')}</p>
          </div>

          <ul className="overflow-hidden rounded-[20px] bg-paper text-ink shadow-card lg:col-span-5 lg:col-start-8">
            {actions.map((action) => (
              <li key={action.href} className="border-b border-ink/10 last:border-b-0">
                <Link href={action.href} className="group/row flex min-h-[4.5rem] items-center justify-between gap-4 px-4 py-3.5 transition-colors hover:bg-sand/70 md:px-5 md:py-4">
                  <span className="min-w-0">
                    <span className="block text-[1.05rem] font-semibold leading-snug">{action.title}</span>
                    <span className="mt-0.5 block text-[0.92rem] leading-snug text-ink/70">{action.hint}</span>
                  </span>
                  <span
                    aria-hidden
                    className={cn(
                      'grid size-9 shrink-0 place-items-center rounded-full transition-colors',
                      action.primary ? 'bg-sun text-night' : 'border border-ink/20 text-ink group-hover/row:border-ink/45',
                    )}
                  >
                    <ArrowRight className="size-4 transition-transform duration-300 group-hover/row:translate-x-0.5" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
