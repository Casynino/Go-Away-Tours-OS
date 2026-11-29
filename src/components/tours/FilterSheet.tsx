'use client';
// The "Filters" button on phones and the sheet it opens. The sheet is a native <dialog>, so focus stays
// inside it, Escape closes it and the page behind is inert. It closes itself when the form inside is sent or
// a link inside is followed. Without JavaScript the same form is laid out in the page (tours.module.css).

import { useRef, type ReactNode } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import styles from './tours.module.css';

type Props = {
  /** Text of the button, e.g. "Filters". */
  label: string;
  /** Heading of the sheet. */
  title: string;
  closeLabel: string;
  /** How many filters are on; shown as a small count on the button. */
  count: number;
  /** Already worded, e.g. "2 active"; read out with the button. */
  countLabel?: string;
  children: ReactNode;
};

export function FilterSheet({ label, title, closeLabel, count, countLabel, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className={cn(styles.trigger, 'chip shrink-0 !gap-2 !pl-3.5 focus-visible:outline-teal', count > 0 && '!border-teal/45 !pr-2')}
      >
        <SlidersHorizontal aria-hidden className="size-4 text-teal" strokeWidth={1.75} />
        {label}
        {count > 0 && (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-teal px-1 text-[0.72rem] font-semibold leading-none text-paper">
            <span aria-hidden>{count}</span>
            <span className="sr-only">{countLabel ?? count}</span>
          </span>
        )}
      </button>

      <dialog
        ref={dialog}
        aria-label={title}
        // The form inside moves to the new address by itself; the sheet only has to get out of the way.
        onSubmit={close}
        onClick={(event) => {
          // A tap on the dimmed page (the dialog element itself) or on a link inside closes the sheet.
          if (event.target === event.currentTarget) close();
          else if (event.target instanceof Element && event.target.closest('a')) close();
        }}
        className={cn(
          styles.sheet,
          'fixed inset-x-0 bottom-0 top-auto m-0 max-h-[88dvh] w-full max-w-none overflow-hidden rounded-t-[24px] bg-paper p-0 text-ink shadow-[0_-18px_48px_-18px_rgb(13_31_31/0.45)]',
        )}
      >
        <div className="flex max-h-[88dvh] flex-col">
          <div aria-hidden className={cn(styles.sheetGrip, 'mx-auto mt-2.5 h-1 w-9 shrink-0 rounded-full bg-ink/15')} />
          <div className="flex shrink-0 items-center justify-between gap-4 px-4 pb-1 pt-2">
            <h2 className="text-[1.375rem] leading-tight text-ink">{title}</h2>
            <button
              type="button"
              onClick={close}
              aria-label={closeLabel}
              className={cn(styles.sheetClose, '-mr-1.5 grid size-11 place-items-center rounded-full text-ink/70 transition-colors hover:bg-ink/5 hover:text-ink focus-visible:outline-teal')}
            >
              <X aria-hidden className="size-5" strokeWidth={1.75} />
            </button>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pt-2">{children}</div>
        </div>
      </dialog>
    </>
  );
}
