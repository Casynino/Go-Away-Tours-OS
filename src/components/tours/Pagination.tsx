// Real pagination links for the catalogue: previous, numbered pages, next. Every page is its own URL.

import { useTranslations } from 'next-intl';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { tourHref, type TourQuery } from './query';

type Props = { query: TourQuery; page: number; pageCount: number };

/** 1 … 4 5 6 … 12: first, last and the neighbours of the current page. */
function pageList(page: number, pageCount: number): Array<number | 'gap'> {
  const wanted = new Set([1, pageCount, page - 1, page, page + 1].filter((n) => n >= 1 && n <= pageCount));
  const sorted = [...wanted].sort((a, b) => a - b);
  const out: Array<number | 'gap'> = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push('gap');
    out.push(n);
  });
  return out;
}

const STEP =
  'inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-ink/20 px-4 text-[0.95rem] font-semibold text-ink transition-colors hover:border-ink/55 hover:bg-ink/5 focus-visible:outline-teal';

export function Pagination({ query, page, pageCount }: Props) {
  const t = useTranslations('packages.list.pagination');
  const m = useTranslations('meta');
  if (pageCount <= 1) return null;

  return (
    <nav aria-label={t('label')} className="mt-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t border-ink/15 pt-6">
      <p className="text-sm text-ink/65 sm:order-2">{m('pageOf', { page, pageCount })}</p>

      {page > 1 ? (
        <Link href={tourHref({ ...query, page: page - 1 })} rel="prev" className={cn(STEP, 'group sm:order-1')}>
          <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
          {t('previous')}
        </Link>
      ) : (
        <span className="hidden sm:order-1 sm:block sm:w-28" aria-hidden />
      )}

      <ol className="order-last flex w-full items-center justify-center gap-1 sm:order-2 sm:w-auto">
        {pageList(page, pageCount).map((item, i) =>
          item === 'gap' ? (
            <li key={`gap-${i}`} aria-hidden className="px-1 text-ink/45">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={tourHref({ ...query, page: item })}
                aria-label={item === page ? t('current', { page: item }) : t('page', { page: item })}
                aria-current={item === page ? 'page' : undefined}
                className={cn(
                  'grid size-11 place-items-center rounded-[10px] font-display text-lg transition-colors focus-visible:outline-teal',
                  item === page ? 'bg-teal text-paper' : 'text-ink hover:bg-ink/8',
                )}
              >
                {item}
              </Link>
            </li>
          ),
        )}
      </ol>

      {page < pageCount ? (
        <Link href={tourHref({ ...query, page: page + 1 })} rel="next" className={cn(STEP, 'group sm:order-3')}>
          {t('next')}
          <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
        </Link>
      ) : (
        <span className="hidden sm:order-3 sm:block sm:w-28" aria-hidden />
      )}
    </nav>
  );
}
