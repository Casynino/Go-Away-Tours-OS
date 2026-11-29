// One traveller's words in a small glass card. Shows only what was recorded: no rating, country, trip or date
// is ever filled in.

import type { ReactNode } from 'react';
import { Link } from '@/i18n/navigation';
import type { TestimonialData } from '@/lib/catalog';
import { Photo } from '@/components/media/Photo';
import { ROUTES } from '@/components/site/nav';
import { cn } from '@/lib/cn';
import { Rating } from './Rating';

export type TestimonialLabels = {
  /** "Rated 4 out of 5", already filled in; undefined when there is no rating. */
  rating?: string;
  /** "Travelled March 2027", already filled in; '' when there is no date. */
  travelled: string;
  travelledDateTime: string;
  viewTrip: string;
};

type Props = {
  testimonial: TestimonialData;
  labels: TestimonialLabels;
  /** "lead" sets the quote in the display serif, for the one that opens the page. */
  variant?: 'card' | 'lead';
  className?: string;
};

function tripLine(testimonial: TestimonialData, viewTrip: string): ReactNode {
  if (testimonial.package) {
    return (
      <Link
        href={`${ROUTES.tours}/${testimonial.package.slug}`}
        title={viewTrip}
        className="underline decoration-white/30 underline-offset-4 transition-colors hover:text-sun hover:decoration-sun"
      >
        {testimonial.tripLabel ?? testimonial.package.title}
      </Link>
    );
  }
  return testimonial.tripLabel;
}

export function TestimonialCard({ testimonial, labels, variant = 'card', className }: Props) {
  const lead = variant === 'lead';
  const hasRating = testimonial.rating !== null && labels.rating !== undefined;
  const trip = tripLine(testimonial, labels.viewTrip);

  return (
    <figure className={cn('glass flex h-full flex-col', lead ? 'p-5 sm:p-6' : 'p-4 sm:p-5', className)}>
      <div className="flex items-start justify-between gap-4">
        <span aria-hidden className={cn('block select-none font-display leading-none text-sun/80', lead ? 'h-6 text-[3.25rem]' : 'h-5 text-[2.6rem]')}>
          “
        </span>
        {hasRating && testimonial.rating !== null && <Rating rating={testimonial.rating} label={labels.rating ?? ''} />}
      </div>

      <blockquote
        className={cn(
          'grow whitespace-pre-line',
          lead ? 'mt-2.5 font-display text-[1.3rem] leading-[1.28] text-paper sm:text-[1.55rem]' : 'mt-2 text-[0.9375rem] leading-relaxed text-sand',
        )}
      >
        {testimonial.quote}
      </blockquote>

      <figcaption className="mt-4 flex items-center gap-3 border-t border-white/10 pt-3.5">
        {testimonial.photoUrl && (
          <span className="relative block size-10 shrink-0 overflow-hidden rounded-full">
            <Photo src={testimonial.photoUrl} alt="" fill sizes="40px" />
          </span>
        )}
        <span className="min-w-0 text-[0.8125rem] leading-snug text-mist">
          <span className="block text-[0.9375rem] font-semibold text-paper">
            {testimonial.travelerName}
            {testimonial.country && <span className="font-normal text-mist">, {testimonial.country}</span>}
          </span>
          {trip && <span className="mt-0.5 block">{trip}</span>}
          {labels.travelled && (
            <time dateTime={labels.travelledDateTime} className="mt-0.5 block">
              {labels.travelled}
            </time>
          )}
        </span>
      </figcaption>
    </figure>
  );
}
