import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type Column = {
  key: string;
  label: string;
  align?: 'right';
  /** Where it goes when a row becomes a small card on a phone. Without this it is shown with its name above it. */
  phone?: 'title' | 'end' | 'wide' | 'hide';
  /** Left out between the phone layout and this screen width, to keep the table readable. */
  from?: 'lg' | 'xl' | '2xl';
};
export type Row = { id: string; href?: string; cells: Record<string, ReactNode> };

const HIDE = { lg: 'md:max-lg:hidden', xl: 'md:max-xl:hidden', '2xl': 'md:max-2xl:hidden' };

/**
 * The staff app's one table: a tinted heading row and thin dividers, turning into stacked cards on phones.
 * A row with an address opens it from any cell; the keyboard stops on it once.
 */
export function DataTable({ caption, columns, rows, empty }: { caption: string; columns: Column[]; rows: Row[]; empty: string }) {
  if (rows.length === 0) return <p className="px-4 py-8 text-center text-sm text-mist">{empty}</p>;
  return (
    <div className="data-table">
      <table>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cn(c.align === 'right' && '!text-right', c.from && HIDE[c.from])}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((c, i) => {
                const inner = cn('cell', c.align === 'right' && 'md:items-end md:text-right');
                return (
                  <td key={c.key} data-label={c.label} data-phone={c.phone ?? 'half'} className={c.from && HIDE[c.from]}>
                    {row.href ? (
                      <Link href={row.href} tabIndex={i === 0 ? undefined : -1} className={inner}>
                        {row.cells[c.key]}
                      </Link>
                    ) : (
                      <div className={inner}>{row.cells[c.key]}</div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The usual two-line cell: what it is, and one quieter line under it. */
export function TwoLines({ main, sub }: { main: ReactNode; sub?: ReactNode }) {
  return (
    <>
      <span className="block break-words font-semibold text-paper">{main}</span>
      {sub && <span className="block break-words text-xs text-mist">{sub}</span>}
    </>
  );
}

/** Money received against the agreed price, with a thin bar. */
export function PaidBar({ text, share }: { text: string; share: number }) {
  return (
    <>
      <span className="block whitespace-nowrap text-xs tabular-nums text-sand">{text}</span>
      <span aria-hidden className="mt-1.5 block h-1.5 w-full max-w-40 overflow-hidden rounded-full bg-white/10">
        <span className="block h-full rounded-full bg-[#0f9d76]" style={{ width: `${share}%` }} />
      </span>
    </>
  );
}
