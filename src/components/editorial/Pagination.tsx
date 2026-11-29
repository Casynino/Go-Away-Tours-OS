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
  'group/page inline-flex h-10 items-center gap-2 rounded-[8px] border border-white/15 bg-night/45 px-3.5 text-[0.875rem] font-semibold text-sand transition-colors hover:border-white/35 hover:text-paper';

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
    <nav aria-label={label} className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 md:mt-7">
      <div className="flex-1">
        {page > 1 && (
          <Link href={pageHref(basePath, page - 1)} rel="prev" className={LINK}>
            <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover/page:-translate-x-0.5" />
            {previousLabel}
          </Link>
        )}
      </div>
      <p className="shrink-0 text-[0.8125rem] tabular-nums text-mist on-world max-sm:order-last max-sm:w-full max-sm:text-center">{status}</p>
      <div className="flex flex-1 justify-end">
        {page < pageCount && (
          <Link href={pageHref(basePath, page + 1)} rel="next" className={LINK}>
            {nextLabel}
            <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/page:translate-x-0.5" />
          </Link>
        )}
      </div>
    </nav>
  );
}
