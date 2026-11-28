// The standard hero for inner pages: a photo (by name or URL) or a video reel, a scrim tuned for white text,
// then eyebrow, h1, intro, actions, and a handwritten margin note.
// Usage: <PageHero size="tall" photo="kili-peak" eyebrow="Kilimanjaro" title="…" intro="…" note="pole pole" breadcrumb={<Breadcrumbs … />} actions={…} />

import type { CSSProperties, ReactNode } from 'react';
import type { PhotoName, VideoName } from '@/lib/media';
import { cn } from '@/lib/cn';
import { KenBurns } from '@/components/motion/KenBurns';
import { Photo } from './Photo';
import { VideoReel } from './VideoReel';

export type PageHeroProps = {
  title: string;
  eyebrow?: string;
  intro?: string;
  /** One short handwritten phrase in the margin. Decorative, so keep real information out of it. */
  note?: string;
  /** compact is about 52dvh, tall about 78dvh. */
  size?: 'compact' | 'tall';

  /** A stock photo by name… */
  photo?: PhotoName;
  /** …or a photo from the database. A missing URL falls back to `photo`, then to a drawn contour surface. */
  imageUrl?: string | null;
  imageAlt?: string | null;
  /** Extra classes for the image, e.g. "object-[50%_30%]" to keep a summit in frame. */
  imageClassName?: string;
  /** Video loops instead of a photo. */
  clips?: readonly VideoName[];
  portraitClip?: VideoName;
  pauseLabel?: string;
  playLabel?: string;

  breadcrumb?: ReactNode;
  actions?: ReactNode;
  /** Extra content under the intro (key facts, a price line). */
  children?: ReactNode;
  className?: string;
};

function delay(ms: number): CSSProperties {
  return { animationDelay: `${ms}ms` };
}

export function PageHero({
  title,
  eyebrow,
  intro,
  note,
  size = 'compact',
  photo,
  imageUrl,
  imageAlt,
  imageClassName,
  clips,
  portraitClip,
  pauseLabel,
  playLabel,
  breadcrumb,
  actions,
  children,
  className,
}: PageHeroProps) {
  const tall = size === 'tall';
  const hasVideo = Boolean(clips && clips.length > 0);

  return (
    <section
      className={cn(
        'relative isolate flex overflow-hidden bg-night text-paper',
        tall ? 'min-h-[max(78dvh,34rem)]' : 'min-h-[max(52dvh,25rem)]',
        className,
      )}
    >
      {hasVideo && clips ? (
        <VideoReel
          clips={clips}
          portraitClip={portraitClip}
          priority
          ticks
          pauseLabel={pauseLabel}
          playLabel={playLabel}
          overlayClassName="hero-scrim"
          controlClassName="right-4 top-24 lg:bottom-8 lg:right-10 lg:top-auto"
        />
      ) : imageUrl ? (
        <div className="absolute inset-0 -z-20 overflow-hidden">
          <KenBurns toward="left">
            <Photo src={imageUrl} alt={imageAlt ?? ''} fill priority sizes="100vw" className={imageClassName} />
          </KenBurns>
        </div>
      ) : photo ? (
        <div className="absolute inset-0 -z-20 overflow-hidden">
          <KenBurns toward="left">
            <Photo name={photo} fill priority sizes="100vw" className={imageClassName} />
          </KenBurns>
        </div>
      ) : (
        <div className="contour-lines-light absolute inset-0 -z-20 bg-deep" aria-hidden="true" />
      )}

      {!hasVideo && <div className="hero-scrim pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />}

      {/* The wrapper lets clicks through to the video control; the text blocks take them back. */}
      <div className="pointer-events-none relative z-10 mx-auto flex w-full max-w-7xl flex-col px-safe pb-9 pt-28 lg:px-10 lg:pb-14 lg:pt-36">
        {breadcrumb && (
          <div className={cn('rise-in pointer-events-auto mb-8 w-fit text-sm text-sand/85', hasVideo && 'max-w-[calc(100%-3.5rem)]')} style={delay(60)}>
            {breadcrumb}
          </div>
        )}

        <div className="mt-auto grid items-end gap-x-10 gap-y-6 lg:grid-cols-12">
          <div className={cn('pointer-events-auto', tall ? 'lg:col-span-8' : 'lg:col-span-9')}>
            {eyebrow && (
              <p className="rise-in eyebrow flex items-center gap-3" style={delay(80)}>
                <span className="h-px w-8 bg-sun" aria-hidden="true" />
                {eyebrow}
              </p>
            )}
            <h1
              className={cn(
                'rise-in mt-4 max-w-[18ch] text-paper',
                tall ? 'text-[clamp(2.6rem,7.5vw,6rem)] leading-[0.98]' : 'text-[clamp(2.25rem,5.6vw,4.25rem)] leading-[1.02]',
              )}
              style={delay(140)}
            >
              {title}
            </h1>
            {intro && (
              <p className="rise-in mt-5 max-w-[58ch] text-[1.0625rem] leading-relaxed text-sand lg:text-lg" style={delay(240)}>
                {intro}
              </p>
            )}
            {children && (
              <div className="rise-in mt-6" style={delay(300)}>
                {children}
              </div>
            )}
            {actions && (
              <div className="rise-in mt-7 flex flex-wrap items-center gap-3" style={delay(340)}>
                {actions}
              </div>
            )}
          </div>

          {note && (
            <div
              className={cn('rise-in hidden justify-self-end sm:block lg:col-span-3 lg:col-start-10', hasVideo && 'lg:pb-16')}
              style={delay(520)}
              aria-hidden="true"
            >
              <p className="-rotate-[5deg] font-script text-[1.75rem] leading-[1.1] text-sun lg:text-[2.1rem]">{note}</p>
              {/* A pen stroke under the note. */}
              <svg viewBox="0 0 150 14" className="mt-1 h-3 w-32 -rotate-[5deg] text-sun/80" fill="none">
                <path d="M2 9c18-6 34 5 52-1s30-6 46-1 30 3 48-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
