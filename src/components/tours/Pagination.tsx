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
  'group inline-flex h-10 items-center gap-2 rounded-[8px] border border-white/15 bg-night/45 px-3.5 text-[0.875rem] font-semibold text-sand transition-colors hover:border-white/40 hover:text-paper max-sm:w-10 max-sm:justify-center max-sm:px-0';

export function Pagination({ query, page, pageCount }: Props) {
  const t = useTranslations('packages.list.pagination');
  const m = useTranslations('meta');
  if (pageCount <= 1) return null;

  return (
    <nav aria-label={t('label')} className="mt-6 flex items-center justify-between gap-3 sm:justify-center sm:gap-4">
      <p className="sr-only">{m('pageOf', { page, pageCount })}</p>

      {page > 1 ? (
        <Link href={tourHref({ ...query, page: page - 1 })} rel="prev" className={STEP}>
          <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" strokeWidth={1.75} />
          <span className="max-sm:sr-only">{t('previous')}</span>
        </Link>
      ) : (
        <span className="w-10 sm:hidden" aria-hidden />
      )}

      <ol className="flex items-center justify-center gap-1.5">
        {pageList(page, pageCount).map((item, i) =>
          item === 'gap' ? (
            <li key={`gap-${i}`} aria-hidden className="px-0.5 text-mist/70">
              …
            </li>
          ) : (
            <li key={item}>
              <Link
                href={tourHref({ ...query, page: item })}
                aria-label={item === page ? t('current', { page: item }) : t('page', { page: item })}
                aria-current={item === page ? 'page' : undefined}
                className={cn(
                  'grid size-10 place-items-center rounded-[8px] text-[0.875rem] font-semibold tabular-nums transition-colors',
                  item === page ? 'bg-sun text-night' : 'border border-white/15 bg-night/45 text-sand hover:border-white/40 hover:text-paper',
                )}
              >
                {item}
              </Link>
            </li>
          ),
        )}
      </ol>

      {page < pageCount ? (
        <Link href={tourHref({ ...query, page: page + 1 })} rel="next" className={STEP}>
          <span className="max-sm:sr-only">{t('next')}</span>
          <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" strokeWidth={1.75} />
        </Link>
      ) : (
        <span className="w-10 sm:hidden" aria-hidden />
      )}
    </nav>
  );
}
