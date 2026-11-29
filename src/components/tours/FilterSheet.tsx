'use client';
// The "Filters" button on phones and the sheet it opens. The sheet is a native <dialog>, so focus stays
// inside it, Escape closes it and the page behind is inert. It closes itself when the form inside is sent or
// a link inside is followed. Without JavaScript the same form is laid out in the page (tours.module.css).

import { useRef, type ReactNode } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import styles from './tours.module.css';
import { CHIP, CHIP_OFF } from './ui';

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
        className={cn(styles.trigger, CHIP, count > 0 ? 'border-sun/70 bg-night/45 text-paper' : CHIP_OFF)}
      >
        <SlidersHorizontal aria-hidden className="size-4 text-sun" strokeWidth={1.75} />
        {label}
        {count > 0 && (
          <span className="grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded-full bg-sun px-1 text-[0.6875rem] font-bold leading-none text-night">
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
          'fixed inset-x-0 bottom-0 top-auto m-0 max-h-[88dvh] w-full max-w-none overflow-hidden rounded-t-[14px] border-t border-white/10 bg-deep p-0 text-sand',
        )}
      >
        <div className="flex max-h-[88dvh] flex-col">
          <div aria-hidden className={cn(styles.sheetGrip, 'mx-auto mt-2 h-1 w-9 shrink-0 rounded-full bg-mist/30')} />
          <div className="flex shrink-0 items-center justify-between gap-4 px-4 pt-1">
            <h2 className="font-display text-[1.25rem] leading-tight text-paper">{title}</h2>
            <button
              type="button"
              onClick={close}
              aria-label={closeLabel}
              className={cn(styles.sheetClose, '-mr-2 grid size-11 place-items-center rounded-[8px] text-mist transition-colors hover:bg-mist/10 hover:text-paper')}
            >
              <X aria-hidden className="size-5" strokeWidth={1.75} />
            </button>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-4 pt-1.5">{children}</div>
        </div>
      </dialog>
    </>
  );
}
