// Previous / next links for a paginated journal list. Renders nothing when there is one page.
// Usage: <Pagination basePath="/travel-guide" page={2} pageCount={4} label="…" previousLabel="…" nextLabel="…" status="Page 2 of 4" />

import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';

type Props = {
  basePath: string;
  page: number;
  pageCount: number;
  label: string;
  previousLabel: string;
  nextLabel: string;
  /** "Page 2 of 4", already translated. */
  status: string;
};

const LINK =
  'group/page inline-flex min-h-11 items-center gap-2 rounded-full border border-ink/15 px-4 text-[0.95rem] font-semibold text-ink transition-colors hover:border-ink/40 hover:bg-ink/5';

function pageHref(basePath: string, page: number) {
  return page <= 1 ? basePath : `${basePath}?page=${page}`;
}

/** Reads ?page= safely: anything that is not a whole number above zero becomes page 1. */
export function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(page) && page > 0 && page < 10000 ? page : 1;
}

export function Pagination({ basePath, page, pageCount, label, previousLabel, nextLabel, status }: Props) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label={label} className="mt-8 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 md:mt-12">
      <div className="flex-1">
        {page > 1 && (
          <Link href={pageHref(basePath, page - 1)} rel="prev" className={LINK}>
            <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover/page:-translate-x-1" />
            {previousLabel}
          </Link>
        )}
      </div>
      <p className="shrink-0 text-sm tabular-nums text-ink/60 max-sm:order-last max-sm:w-full max-sm:text-center">{status}</p>
      <div className="flex flex-1 justify-end">
        {page < pageCount && (
          <Link href={pageHref(basePath, page + 1)} rel="next" className={LINK}>
            {nextLabel}
            <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/page:translate-x-1" />
          </Link>
        )}
      </div>
    </nav>
  );
}
