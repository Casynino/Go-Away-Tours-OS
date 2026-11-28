// One traveller's words. Shows only what was recorded: no rating, country, trip or date is ever filled in.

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
  /** "lead" is the large pull quote that opens the page. */
  variant?: 'card' | 'lead';
  className?: string;
};

function tripLine(testimonial: TestimonialData, viewTrip: string): ReactNode {
  if (testimonial.package) {
    return (
      <Link
        href={`${ROUTES.tours}/${testimonial.package.slug}`}
        title={viewTrip}
        className="underline decoration-teal/40 underline-offset-4 transition-colors hover:text-teal hover:decoration-teal"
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
    <figure
      className={cn(
        'relative',
        lead ? 'pl-0' : 'rounded-[14px] border border-ink/10 bg-paper p-6 sm:p-7',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'block select-none font-display leading-none text-teal/30',
          lead ? 'h-12 text-[6.5rem] lg:h-16 lg:text-[9rem]' : 'h-8 text-[4.25rem]',
        )}
      >
        “
      </span>

      {hasRating && testimonial.rating !== null && (
        <Rating rating={testimonial.rating} label={labels.rating ?? ''} className={lead ? 'mb-5 mt-3' : 'mb-3 mt-2'} />
      )}

      <blockquote
        className={cn(
          'whitespace-pre-line text-ink',
          lead
            ? 'max-w-[26ch] font-display text-[clamp(1.6rem,3.5vw,2.85rem)] leading-[1.14] sm:max-w-[30ch]'
            : 'text-[1.0625rem] leading-relaxed text-ink/85',
          !hasRating && (lead ? 'mt-3' : 'mt-2'),
        )}
      >
        {testimonial.quote}
      </blockquote>

      <figcaption className={cn('flex items-center gap-4', lead ? 'mt-8' : 'mt-6 border-t border-ink/10 pt-5')}>
        {testimonial.photoUrl && (
          <span className={cn('relative block shrink-0 overflow-hidden rounded-full', lead ? 'size-14' : 'size-11')}>
            <Photo src={testimonial.photoUrl} alt="" fill sizes="56px" />
          </span>
        )}
        <span className="min-w-0 text-sm leading-snug text-ink/65">
          <span className="block text-base font-semibold text-ink">
            {testimonial.travelerName}
            {testimonial.country && <span className="font-normal text-ink/65">, {testimonial.country}</span>}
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
