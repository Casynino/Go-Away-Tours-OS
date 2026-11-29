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
        'relative rounded-[20px] md:rounded-card',
        lead
          ? 'grid gap-x-10 gap-y-6 bg-sand p-5 sm:p-8 lg:grid-cols-12 lg:items-end lg:p-12'
          : 'flex h-full flex-col border border-ink/8 bg-paper p-5 shadow-card md:p-6',
        className,
      )}
    >
      <div className={cn(lead ? 'lg:col-span-8' : 'grow')}>
        <div className="flex items-start justify-between gap-4">
          <span
            aria-hidden
            className={cn('block select-none font-display leading-none text-teal/30', lead ? 'h-10 text-[5.5rem] lg:h-14 lg:text-[8rem]' : 'h-7 text-[3.75rem]')}
          >
            “
          </span>
          {hasRating && testimonial.rating !== null && <Rating rating={testimonial.rating} label={labels.rating ?? ''} />}
        </div>

        <blockquote
          className={cn(
            'whitespace-pre-line',
            lead
              ? 'mt-3 max-w-[30ch] font-display text-[clamp(1.5rem,3.2vw,2.6rem)] leading-[1.16] text-ink lg:mt-4'
              : 'mt-2 leading-relaxed text-ink/80 md:text-[1.0625rem]',
          )}
        >
          {testimonial.quote}
        </blockquote>
      </div>

      <figcaption
        className={cn('flex items-center gap-3.5', lead ? 'border-t border-ink/10 pt-5 lg:col-span-4 lg:border-l lg:border-t-0 lg:pb-1 lg:pl-8 lg:pt-0' : 'mt-5 border-t border-ink/8 pt-4')}
      >
        {testimonial.photoUrl && (
          <span className={cn('relative block shrink-0 overflow-hidden rounded-full', lead ? 'size-14' : 'size-11')}>
            <Photo src={testimonial.photoUrl} alt="" fill sizes="56px" />
          </span>
        )}
        <span className="min-w-0 text-[0.875rem] leading-snug text-ink/65">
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
