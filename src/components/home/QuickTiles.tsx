// The kinds of trip as a row of small photo tiles: one swipe row on phones, six across on tablets.
// From `lg` the same choices are shown by <WaysIn>, so this row is hidden there.

import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { Photo } from '@/components/media/Photo';
import type { Way } from './WaysIn';
import styles from './home.module.css';

type Props = {
  ways: Way[];
  /** Accessible name of the row, already translated. */
  label: string;
  /** A few handwritten words above the row. */
  note: string;
  className?: string;
};

export function QuickTiles({ ways, label, note, className }: Props) {
  return (
    <nav aria-label={label} className={className}>
      <p className="mb-3 inline-block -rotate-2 font-script text-[1.5rem] leading-none text-teal md:mb-4 md:text-[1.7rem]" aria-hidden="true">
        {note}
      </p>
      <ul
        className={cn(
          styles.tiles,
          '-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 [scroll-padding-inline:1rem] md:mx-0 md:grid md:grid-cols-6 md:gap-4 md:overflow-visible md:px-0 md:pb-0',
        )}
      >
        {ways.map((way, index) => (
          // Three and a bit fit a phone, so the row shows there is more to swipe to.
          <li key={way.key} className="w-[5.875rem] shrink-0 snap-start min-[400px]:w-[6.25rem] md:w-auto">
            <Link href={way.href} className="group block">
              <span className="relative block aspect-[4/5] overflow-hidden rounded-[18px] bg-sand shadow-card md:rounded-[20px]">
                <Photo
                  name={way.tile ?? way.photo}
                  alt=""
                  fill
                  quality={60}
                  priority={index < 4}
                  sizes="(min-width: 768px) 16vw, 100px"
                  className={cn('transition-transform duration-700 ease-out-soft group-hover:scale-[1.05]', way.focus)}
                />
              </span>
              <span className="mt-2 block text-balance text-[0.875rem] font-semibold leading-tight text-ink md:mt-2.5 md:text-[0.95rem]">
                {way.short ?? way.name}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
