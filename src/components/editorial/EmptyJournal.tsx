// The designed empty state shared by the travel guide, the questions and the reviews: a picture (or silent
// video) with a note card overlapping its corner, and real actions. It never shows stand-in content.

import type { ReactNode } from 'react';
import type { PhotoName, VideoName } from '@/lib/media';
import { Photo } from '@/components/media/Photo';
import { VideoReel } from '@/components/media/VideoReel';
import { Reveal } from '@/components/motion/Reveal';
import { RevealImage } from '@/components/motion/RevealImage';
import { Section } from '@/components/site/Section';

type Props = {
  headingId: string;
  title: string;
  text: string;
  /** One short handwritten phrase. */
  note?: string;
  photo: PhotoName;
  /** Silent loops instead of the photo. */
  clips?: readonly VideoName[];
  pauseLabel?: string;
  playLabel?: string;
  /** Buttons and links (write them for an ivory surface). */
  children: ReactNode;
  /** Optional second block under the actions (for example "travelled with us?"). */
  footer?: ReactNode;
};

const MEDIA = 'aspect-[4/3] rounded-[20px] sm:aspect-[16/10] md:rounded-card lg:col-span-8 lg:col-start-1 lg:row-start-1';

export function EmptyJournal({ headingId, title, text, note, photo, clips, pauseLabel, playLabel, children, footer }: Props) {
  return (
    <Section labelledBy={headingId} space="md" innerClassName="max-lg:!px-2.5">
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-end">
        {clips && clips.length > 0 ? (
          <div className={`relative isolate overflow-hidden bg-night ${MEDIA}`}>
            <VideoReel clips={clips} pauseLabel={pauseLabel} playLabel={playLabel} controlClassName="left-3 top-3 md:left-4 md:top-4" />
          </div>
        ) : (
          <RevealImage from="left" className={MEDIA}>
            <Photo name={photo} fill sizes="(min-width: 1280px) 820px, (min-width: 1024px) 64vw, 94vw" />
          </RevealImage>
        )}

        <Reveal
          delay={140}
          className="relative z-10 mx-2.5 -mt-12 rounded-[20px] border border-ink/8 bg-paper p-5 shadow-card-lg sm:mx-8 sm:-mt-16 sm:p-8 md:rounded-card lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:mx-0 lg:mb-10 lg:mt-0 lg:p-10"
        >
          {note && (
            <p aria-hidden className="mb-2 inline-block -rotate-2 font-script text-[1.6rem] leading-none text-teal md:mb-3 md:text-[1.8rem]">
              {note}
            </p>
          )}
          <h2 id={headingId} className="text-[clamp(1.6rem,3.4vw,2.7rem)] leading-[1.06] text-ink">
            {title}
          </h2>
          <p className="mt-3 max-w-[52ch] leading-relaxed text-ink/75 md:mt-4 md:text-[1.0625rem]">{text}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3 md:mt-7">{children}</div>
          {footer && <div className="mt-6 border-t border-ink/10 pt-5 md:mt-8 md:pt-6">{footer}</div>}
        </Reveal>
      </div>
    </Section>
  );
}
