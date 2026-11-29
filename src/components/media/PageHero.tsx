// The standard hero for inner pages: a large photo (by name or URL) or a video reel inside a rounded frame with
// margins, so the living backdrop shows around it. The picture is darkened only behind the text.
// Usage: <PageHero size="tall" photo="kili-peak" eyebrow="Kilimanjaro" title="…" intro="…" note="pole pole" breadcrumb={<Breadcrumbs … />} actions={…} />
// panel="sheet" moves intro, children and actions onto an ivory sheet that overlaps the picture's bottom edge.

import type { CSSProperties, ReactNode } from 'react';
import type { PhotoName, VideoName } from '@/lib/media';
import { cn } from '@/lib/cn';
import { KenBurns } from '@/components/motion/KenBurns';
import { Photo } from './Photo';
import { VideoReel } from './VideoReel';
import scrim from './scrim.module.css';
import styles from './PageHero.module.css';

export type PageHeroProps = {
  title: string;
  eyebrow?: string;
  intro?: string;
  /** One short handwritten phrase in the margin. Decorative, so keep real information out of it. */
  note?: string;
  /** compact is about 52dvh, tall about 76dvh. */
  size?: 'compact' | 'tall';
  /**
   * Where intro, children and actions sit.
   * photo (default): on the picture's lower gradient, in light text (write children and actions for a dark surface).
   * sheet: on an ivory sheet that overlaps the picture's bottom edge, in dark text (pass paper-tone buttons and chips).
   */
  panel?: 'photo' | 'sheet';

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
  panel = 'photo',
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
  const hasSheet = panel === 'sheet' && Boolean(intro || children || actions);
  const onPhoto = !hasSheet;
  // With only the title on the picture (large type), a lighter shade is enough.
  const titleOnly = hasSheet || !(intro || children || actions);
  // Room the breadcrumb leaves for the video control: the button alone, or the button with its clip ticks.
  const manyClips = Boolean(clips && clips.length > 1);
  const crumbGap = {
    '--crumb-gap': manyClips ? '10.5rem' : '4.5rem',
    '--crumb-gap-narrow': manyClips && !portraitClip ? '10.5rem' : '4.5rem',
  } as CSSProperties;

  return (
    <section className={cn('relative px-2 pt-2 md:px-3 md:pt-3 lg:px-4', hasSheet ? 'pb-5 md:pb-7 lg:pb-9' : 'pb-2 md:pb-3 lg:pb-4', className)}>
      <div
        className={cn(
          styles.frame,
          'relative isolate mx-auto flex w-full max-w-[110rem] flex-col overflow-hidden rounded-[24px] bg-deep text-paper shadow-card-lg md:rounded-sheet lg:rounded-[32px]',
          tall ? 'min-h-[max(76dvh,33rem)]' : 'min-h-[max(52dvh,25rem)]',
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
            // The sheet covers the bottom right corner on wide screens, so the control stays at the top there.
            controlClassName={cn('right-3 top-[4.5rem] md:right-5 md:top-24', !hasSheet && 'lg:bottom-6 lg:right-6 lg:top-auto')}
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
          <div className="contour-lines-light absolute inset-0 -z-20 bg-forest" aria-hidden="true" />
        )}

        {/* A light shade for the site header, which lies over the top of the frame. */}
        <div className={cn(scrim.head, 'absolute inset-x-0 top-0 z-[5] h-28 md:h-32')} aria-hidden="true" />

        {/* The wrapper lets clicks through to the video control; the text blocks take them back. */}
        <div className="pointer-events-none relative z-10 flex w-full grow flex-col">
          <div className="mx-auto w-full max-w-7xl px-4 pt-[4.25rem] md:px-6 md:pt-[5.25rem] lg:px-10">
            {breadcrumb && (
              <div
                className={cn(styles.crumb, 'rise-in pointer-events-auto', hasVideo && styles.crumbBesideControl, hasVideo && !hasSheet && styles.crumbFreeWide)}
                style={{ ...delay(60), ...crumbGap }}
              >
                {breadcrumb}
              </div>
            )}
          </div>

          {/* Clear picture between the header and the text. */}
          <div className={cn('grow', tall ? 'min-h-28' : 'min-h-20')} aria-hidden="true" />

          <div className="relative">
            {/* The only darkening: a shade exactly as tall as the text block, and a soft fade above it. */}
            <div className={cn(styles.shadeFade, titleOnly && styles.light, tall ? 'h-32 lg:h-40' : 'h-24 lg:h-32')} aria-hidden="true" />
            <div className={cn(styles.shade, titleOnly && styles.light)} aria-hidden="true" />

            <div
              className={cn(
                'relative mx-auto grid w-full max-w-7xl items-end gap-x-10 gap-y-5 px-4 md:px-6 lg:grid-cols-12 lg:px-10',
                // With a sheet: room for its overlap, and on wide screens the title ends above the sheet's top edge.
                hasSheet ? 'pb-12 md:pb-14 lg:pb-28' : 'pb-6 md:pb-9 lg:pb-12',
                'pt-1',
              )}
            >
              <div className={cn('pointer-events-auto', hasSheet ? 'lg:col-span-7' : tall ? 'lg:col-span-8' : 'lg:col-span-9')}>
                {eyebrow && (
                  <p className="rise-in eyebrow flex items-center gap-3 !text-paper" style={delay(80)}>
                    <span className="h-px w-8 bg-sun" aria-hidden="true" />
                    {eyebrow}
                  </p>
                )}
                <h1
                  className={cn(
                    'rise-in max-w-[18ch] text-paper',
                    eyebrow && 'mt-3 md:mt-4',
                    tall ? 'text-[clamp(2.35rem,6.6vw,5.25rem)] leading-[1]' : 'text-[clamp(2.1rem,5.2vw,4rem)] leading-[1.03]',
                  )}
                  style={delay(140)}
                >
                  {title}
                </h1>
                {onPhoto && intro && (
                  <p className="rise-in mt-4 max-w-[58ch] text-base leading-relaxed text-paper/90 md:mt-5 md:text-[1.0625rem] lg:text-lg" style={delay(240)}>
                    {intro}
                  </p>
                )}
                {onPhoto && children && (
                  <div className="rise-in mt-5 md:mt-6" style={delay(300)}>
                    {children}
                  </div>
                )}
                {onPhoto && actions && (
                  <div className="rise-in mt-6 flex flex-wrap items-center gap-3 md:mt-7" style={delay(340)}>
                    {actions}
                  </div>
                )}
              </div>

              {note && (
                <div
                  className={cn(
                    'rise-in hidden justify-self-end sm:block lg:col-span-3 lg:col-start-10',
                    hasVideo && onPhoto && 'lg:pb-16',
                    hasSheet && 'lg:pb-6',
                  )}
                  style={delay(520)}
                  aria-hidden="true"
                >
                  <p className={cn(styles.note, '-rotate-[5deg] font-script text-[1.75rem] leading-[1.1] text-sun lg:text-[2.1rem]')}>{note}</p>
                  {/* A pen stroke under the note. */}
                  <svg viewBox="0 0 150 14" className="mt-1 h-3 w-32 -rotate-[5deg] text-sun/85" fill="none">
                    <path d="M2 9c18-6 34 5 52-1s30-6 46-1 30 3 48-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  </svg>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {hasSheet && (
        <div className="relative z-10 mx-auto -mt-8 w-full max-w-7xl px-3 md:px-6 lg:-mt-24 lg:px-10">
          <div
            className="rise-in rounded-[20px] border border-ink/8 bg-paper p-5 text-ink shadow-card-lg sm:rounded-card sm:p-6 lg:ml-auto lg:max-w-[33rem] lg:p-8"
            style={delay(260)}
          >
            {intro && <p className="max-w-[58ch] text-base leading-relaxed text-ink/75 md:text-[1.0625rem]">{intro}</p>}
            {children && <div className={cn(Boolean(intro) && 'mt-5')}>{children}</div>}
            {actions && <div className={cn('flex flex-wrap items-center gap-3', Boolean(intro || children) && 'mt-6')}>{actions}</div>}
          </div>
        </div>
      )}
    </section>
  );
}
