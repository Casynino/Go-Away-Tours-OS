// The lead article on the travel guide index: a large cover with a caption card that overlaps its corner.

import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { GuideCardData } from '@/lib/catalog';
import { ROUTES } from '@/components/site/nav';
import { Reveal } from '@/components/motion/Reveal';
import { RevealImage } from '@/components/motion/RevealImage';
import { GuideCover } from './GuideCover';

type Props = {
  guide: GuideCardData;
  label: string;
  note: string;
  readLabel: string;
  /** Formatted publication date and its machine value; both empty when the guide has no date. */
  date: string;
  dateTime: string;
};

export function GuideLead({ guide, label, note, readLabel, date, dateTime }: Props) {
  const href = `${ROUTES.travelGuide}/${guide.slug}`;
  return (
    <article className="grid grid-cols-1 lg:grid-cols-12 lg:items-end">
      {/* The picture is a second way into the same article, so it stays out of the tab order. */}
      <Link href={href} tabIndex={-1} aria-hidden className="group/cover block lg:col-span-8 lg:col-start-1 lg:row-start-1">
        <RevealImage from="left" className="aspect-[4/3] rounded-[14px] sm:aspect-[16/10]">
          <GuideCover
            url={guide.coverImageUrl}
            alt=""
            priority
            sizes="(min-width: 1280px) 820px, (min-width: 1024px) 64vw, 94vw"
            className="transition-transform duration-700 ease-out-soft group-hover/cover:scale-[1.04]"
          />
        </RevealImage>
      </Link>

      <Reveal
        delay={160}
        className="relative z-10 mx-3 -mt-14 rounded-[14px] border border-ink/10 bg-paper p-6 sm:mx-8 sm:p-8 lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:mx-0 lg:mb-10 lg:mt-0 lg:p-10"
      >
        <p
          aria-hidden
          className="absolute -top-9 right-4 hidden -rotate-3 font-script text-[1.7rem] leading-none text-teal lg:block"
        >
          {note}
        </p>
        <p className="eyebrow !text-teal">
          {label}
          {guide.category ? <span className="text-ink/45"> / {guide.category}</span> : null}
        </p>
        <h2 className="mt-4 text-[clamp(1.75rem,3.4vw,2.75rem)] leading-[1.06] text-ink">
          <Link href={href} className="group/title outline-offset-4">
            <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-[position:0_100%] bg-no-repeat transition-[background-size] duration-500 ease-out-soft group-hover/title:bg-[length:100%_1px]">
              {guide.title}
            </span>
          </Link>
        </h2>
        {guide.excerpt && <p className="mt-4 text-[1.0625rem] leading-relaxed text-ink/75">{guide.excerpt}</p>}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <Link
            href={href}
            aria-hidden
            tabIndex={-1}
            className="group/read inline-flex min-h-11 items-center gap-2 border-b border-teal/40 pb-0.5 font-semibold text-teal transition-colors hover:border-teal"
          >
            {readLabel}
            <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/read:translate-x-1" />
          </Link>
          {date && (
            <time dateTime={dateTime} className="text-sm text-ink/60">
              {date}
            </time>
          )}
        </div>
      </Reveal>
    </article>
  );
}
