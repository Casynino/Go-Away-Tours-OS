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
  /** Buttons and links. */
  children: ReactNode;
  /** Optional second block under the actions (for example "travelled with us?"). */
  footer?: ReactNode;
};

const MEDIA = 'aspect-[4/3] rounded-[14px] sm:aspect-[16/10] lg:col-span-8 lg:col-start-1 lg:row-start-1';

export function EmptyJournal({ headingId, title, text, note, photo, clips, pauseLabel, playLabel, children, footer }: Props) {
  return (
    <Section tone="paper" labelledBy={headingId}>
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:items-end">
        {clips && clips.length > 0 ? (
          <div className={`relative isolate overflow-hidden bg-night ${MEDIA}`}>
            <VideoReel clips={clips} pauseLabel={pauseLabel} playLabel={playLabel} controlClassName="left-4 top-4" />
          </div>
        ) : (
          <RevealImage from="left" className={MEDIA}>
            <Photo name={photo} fill sizes="(min-width: 1280px) 820px, (min-width: 1024px) 64vw, 94vw" />
          </RevealImage>
        )}

        <Reveal
          delay={140}
          className="relative z-10 mx-3 -mt-14 rounded-[14px] border border-ink/10 bg-sand p-6 sm:mx-8 sm:p-8 lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:mx-0 lg:mb-10 lg:mt-0 lg:p-11"
        >
          {note && (
            <p aria-hidden className="mb-3 inline-block -rotate-2 font-script text-[1.8rem] leading-none text-teal">
              {note}
            </p>
          )}
          <h2 id={headingId} className="text-[clamp(1.8rem,3.6vw,2.9rem)] leading-[1.05] text-ink">
            {title}
          </h2>
          <p className="mt-4 max-w-[52ch] text-[1.0625rem] leading-relaxed text-ink/75">{text}</p>
          <div className="mt-7 flex flex-wrap items-center gap-3">{children}</div>
          {footer && <div className="mt-8 border-t border-ink/15 pt-6">{footer}</div>}
        </Reveal>
      </div>
    </Section>
  );
}
