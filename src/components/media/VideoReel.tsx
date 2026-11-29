'use client';
// Crossfading silent video loops over an instant poster. Plays only while on screen; stays on the poster for
// reduced motion or data saver. Usage: <VideoReel clips={['savannah-aerial', 'zebras']} portraitClip="elephant-portrait" priority />
// Put it inside a relative, overflow-hidden box; it fills that box and follows its rounded corners.
// For text over the footage pass scrim="foot" or scrim="corner": they darken only where the text sits.

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { getImageProps } from 'next/image';
import { Pause, Play } from 'lucide-react';
import { VIDEOS, type VideoName } from '@/lib/media';
import { cn } from '@/lib/cn';
import { observe, prefersReducedMotion } from '@/components/motion/observe';
import { Scrim, type ScrimKind } from './Scrim';
import styles from './VideoReel.module.css';

export type VideoReelProps = {
  /** Clips in play order. The first one's poster is what loads with the page. */
  clips: readonly VideoName[];
  /** Tall clip used on its own on narrow upright screens. */
  portraitClip?: VideoName;
  /** Seconds each clip stays up before the next fades in. */
  hold?: number;
  /** Load the poster eagerly (use for a hero at the top of a page). */
  priority?: boolean;
  /** Small ticks showing which clip is playing. */
  ticks?: boolean;
  pauseLabel?: string;
  playLabel?: string;
  className?: string;
  /**
   * A built-in scrim above the footage and below the control, darkening only where text sits:
   * 'foot' along the bottom, 'foot-soft' the same but lighter, 'corner' for a block at the bottom left.
   * Leave it out for clear footage.
   */
  scrim?: Exclude<ScrimKind, 'head'>;
  /** Your own scrim classes instead (the older "hero-scrim" still works but is a heavier, full wash). */
  overlayClassName?: string;
  /** Position of the pause/play control (and ticks). Defaults to the bottom right corner. */
  controlClassName?: string;
};

const NARROW_PORTRAIT = '(max-width: 767px) and (orientation: portrait)';
const FADE_MS = 1400;

type ConnectionNavigator = Navigator & { connection?: { saveData?: boolean } };

function motionAllowed(): boolean {
  const connection = (navigator as ConnectionNavigator).connection;
  return !prefersReducedMotion() && connection?.saveData !== true;
}

export function VideoReel({
  clips,
  portraitClip,
  hold = 8,
  priority = false,
  ticks = false,
  pauseLabel = 'Pause video',
  playLabel = 'Play video',
  className,
  scrim,
  overlayClassName,
  controlClassName,
}: VideoReelProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  // `list` is null until the reel first comes on screen and motion is allowed. Until then only the poster exists.
  const [list, setList] = useState<readonly VideoName[] | null>(null);
  const [inView, setInView] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [current, setCurrent] = useState(0); // clip we want on screen
  const [shown, setShown] = useState<number | null>(null); // clip that is actually playing and faded in
  const [under, setUnder] = useState<number | null>(null); // previous clip, kept underneath during the fade

  const playing = list !== null && inView && !userPaused;

  // Start lazily: nothing is downloaded until the reel is near the screen.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    return observe(
      root,
      (entry) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting && motionAllowed()) {
          setList((prev) => prev ?? (portraitClip && window.matchMedia(NARROW_PORTRAIT).matches ? [portraitClip] : clips));
        }
      },
      { rootMargin: '10% 0px 10% 0px' },
    );
  }, [clips, portraitClip]);

  // Play the wanted clip, pause everything else. Also pauses the lot when off screen or paused by the visitor.
  useEffect(() => {
    rootRef.current?.querySelectorAll<HTMLVideoElement>('video[data-clip]').forEach((video) => {
      const index = Number(video.dataset.clip);
      if (playing && (index === current || index === shown || index === under)) {
        video.play().catch(() => {
          /* Autoplay refused (low power mode and similar): the poster simply stays. */
        });
      } else {
        video.pause();
      }
    });
  }, [playing, current, shown, under, list]);

  // Move on to the next clip after the hold time.
  useEffect(() => {
    if (!playing || !list || list.length < 2 || shown !== current) return;
    const timer = window.setTimeout(() => setCurrent((index) => (index + 1) % list.length), hold * 1000);
    return () => window.clearTimeout(timer);
  }, [playing, list, shown, current, hold]);

  // Drop the clip underneath once the new one has finished fading in.
  useEffect(() => {
    if (under === null) return;
    const timer = window.setTimeout(() => setUnder(null), FADE_MS + 100);
    return () => window.clearTimeout(timer);
  }, [under, shown]);

  const onPlaying = (index: number) => {
    if (index !== current || index === shown) return;
    setUnder(shown);
    setShown(index);
  };

  const first = VIDEOS[clips[0]];
  const portrait = portraitClip ? VIDEOS[portraitClip] : null;
  const common = { fill: true, sizes: '100vw', priority, quality: 60 } as const;
  const { props: posterProps } = getImageProps({ ...common, src: first.poster, alt: first.alt });
  const portraitSrcSet = portrait ? getImageProps({ ...common, src: portrait.poster, alt: '' }).props.srcSet : undefined;

  const mounted = list ? [...new Set([under, shown, current])].filter((index): index is number => index !== null) : [];

  return (
    <div ref={rootRef} className={cn('absolute inset-0 overflow-hidden rounded-[inherit] bg-deep', className)}>
      {/* One poster, art-directed: the tall still on upright phones, the wide one everywhere else. */}
      <picture>
        {portraitSrcSet && <source media={NARROW_PORTRAIT} srcSet={portraitSrcSet} sizes="100vw" />}
        <img {...posterProps} alt={first.alt} className="object-cover" />
      </picture>

      {list &&
        mounted.map((index) => {
          const clip = VIDEOS[list[index]];
          return (
            <video
              key={list[index]}
              data-clip={index}
              src={clip.src}
              muted
              loop
              playsInline
              preload="none"
              disablePictureInPicture
              tabIndex={-1}
              aria-hidden="true"
              onPlaying={() => onPlaying(index)}
              className={cn(
                'absolute inset-0 size-full object-cover transition-opacity ease-linear',
                index === shown ? 'z-[2] opacity-100' : index === under ? 'z-[1] opacity-100' : 'z-[3] opacity-0',
              )}
              style={{ transitionDuration: `${FADE_MS}ms` }}
            />
          );
        })}

      {scrim && <Scrim kind={scrim} className="z-[5]" />}
      {overlayClassName && <div className={cn('pointer-events-none absolute inset-0 z-[5]', overlayClassName)} aria-hidden="true" />}

      {list && (
        <div className={cn(styles.control, 'absolute z-10', controlClassName ?? 'bottom-3 right-3 md:bottom-5 md:right-5')}>
          {ticks && list.length > 1 && (
            <div className={styles.ticks} aria-hidden="true">
              {list.map((name, index) => (
                <span
                  key={name}
                  className={styles.tick}
                  data-state={index < current ? 'done' : index === current ? (playing && shown === current ? 'run' : 'hold') : 'idle'}
                >
                  <span style={{ '--reel-hold': `${hold}s` } as CSSProperties} />
                </span>
              ))}
            </div>
          )}
          <button type="button" onClick={() => setUserPaused((paused) => !paused)} aria-label={userPaused ? playLabel : pauseLabel} className={styles.button}>
            {userPaused ? <Play className="size-4 translate-x-px" strokeWidth={1.75} /> : <Pause className="size-4" strokeWidth={1.75} />}
          </button>
        </div>
      )}
    </div>
  );
}
