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
        <RevealImage from="left" className="aspect-[4/3] rounded-[20px] sm:aspect-[16/10] md:rounded-card">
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
        className="relative z-10 mx-2.5 -mt-14 rounded-[20px] border border-ink/8 bg-paper p-5 shadow-card-lg sm:mx-8 sm:-mt-16 sm:p-8 md:rounded-card lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:mx-0 lg:mb-10 lg:mt-0 lg:p-9"
      >
        <p aria-hidden className="absolute -top-9 right-4 hidden -rotate-3 font-script text-[1.7rem] leading-none text-teal lg:block">
          {note}
        </p>
        <p className="flex flex-wrap items-center gap-2 text-[0.8125rem] font-semibold text-teal">
          <span className="rounded-full bg-teal px-2.5 py-1 leading-none text-paper">{label}</span>
          {guide.category ? <span>{guide.category}</span> : null}
        </p>
        <h2 className="mt-3 text-[clamp(1.6rem,3.2vw,2.6rem)] leading-[1.07] text-ink md:mt-4">
          <Link href={href} className="group/title outline-offset-4">
            <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-[position:0_100%] bg-no-repeat transition-[background-size] duration-500 ease-out-soft group-hover/title:bg-[length:100%_1px]">
              {guide.title}
            </span>
          </Link>
        </h2>
        {guide.excerpt && <p className="mt-3 line-clamp-3 leading-relaxed text-ink/75 md:mt-4 md:line-clamp-none md:text-[1.0625rem]">{guide.excerpt}</p>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 md:mt-6">
          <Link
            href={href}
            aria-hidden
            tabIndex={-1}
            className="group/read inline-flex min-h-11 items-center gap-2 font-semibold text-teal transition-colors hover:text-forest"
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
