// The designed empty state shared by the travel guide, the questions and the reviews: one small glass card
// with a photograph, an honest line and real actions. It never shows stand-in content.

import type { ReactNode } from 'react';
import type { PhotoName } from '@/lib/media';
import { Photo } from '@/components/media/Photo';
import { cn } from '@/lib/cn';

type Props = {
  headingId: string;
  title: string;
  text: string;
  /** One short handwritten phrase. */
  note?: string;
  photo: PhotoName;
  /** One small button and, at most, a quiet text link. */
  children: ReactNode;
  /** Optional second small card beside the first (for example "travelled with us?"). */
  footer?: ReactNode;
};

export function EmptyJournal({ headingId, title, text, note, photo, children, footer }: Props) {
  return (
    <section aria-labelledby={headingId} className="column pb-10 pt-1 md:pb-14 md:pt-2">
      <div className={cn('grid gap-3 lg:gap-4', footer ? 'lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]' : 'max-w-[58rem]')}>
        <div className="glass rise-in grid gap-4 p-3.5 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:gap-6 sm:p-4 xl:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
          <span className="relative block aspect-[16/8] overflow-hidden rounded-[10px] sm:aspect-auto sm:min-h-48">
            <Photo name={photo} alt="" fill sizes="(min-width: 640px) 19rem, 100vw" />
          </span>
          <div className="flex min-w-0 flex-col justify-center px-1 pb-1.5 sm:py-2 sm:pl-0 sm:pr-3">
            {note && (
              <p aria-hidden className="font-script text-[1.35rem] leading-none text-sun">
                {note}
              </p>
            )}
            <h2 id={headingId} className={cn('font-display text-[1.45rem] leading-[1.12] text-paper sm:text-[1.7rem]', note && 'mt-1.5')}>
              {title}
            </h2>
            <p className="mt-2 max-w-[54ch] text-[0.9375rem] leading-relaxed text-sand/85">{text}</p>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5">{children}</div>
          </div>
        </div>
        {footer && <div className="glass rise-in flex flex-col justify-center p-4 [animation-delay:90ms] sm:p-5">{footer}</div>}
      </div>
    </section>
  );
}
