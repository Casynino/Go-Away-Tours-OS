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
  'group/page inline-flex min-h-11 items-center gap-2 border-b border-teal/40 pb-0.5 font-semibold text-teal transition-colors hover:border-teal';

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
    <nav aria-label={label} className="mt-12 flex items-center justify-between gap-4 border-t border-ink/15 pt-6">
      <div className="flex-1">
        {page > 1 && (
          <Link href={pageHref(basePath, page - 1)} rel="prev" className={LINK}>
            <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover/page:-translate-x-1" />
            {previousLabel}
          </Link>
        )}
      </div>
      <p className="shrink-0 text-sm tabular-nums text-ink/60">{status}</p>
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
