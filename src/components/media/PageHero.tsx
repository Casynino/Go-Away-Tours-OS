// The header of an inner page. It sits straight on the live world: breadcrumb, a small label, the title and a
// line of introduction on the left; one compact photograph (or a silent clip) on the right.
// Usage: <PageHero photo="kili-peak" eyebrow="Kilimanjaro" title="…" intro="…" breadcrumb={<Breadcrumbs … />} actions={…} />

import type { ReactNode } from 'react';
import { VIDEOS, type PhotoName, type VideoName } from '@/lib/media';
import { cn } from '@/lib/cn';
import { AutoVideo } from './AutoVideo';
import { Photo } from './Photo';

export type PageHeroProps = {
  title: string;
  eyebrow?: string;
  intro?: string;
  /** One short handwritten phrase. Decorative, so keep real information out of it. */
  note?: string;
  /** tall gives a slightly larger title and picture, for the main page of a section. */
  size?: 'compact' | 'tall';
  /** Kept for older calls. */
  panel?: 'photo' | 'sheet';

  /** A stock photo by name… */
  photo?: PhotoName;
  /** …or a photo from the database. A missing URL falls back to `photo`. */
  imageUrl?: string | null;
  imageAlt?: string | null;
  /** Extra classes for the image, e.g. "object-[50%_30%]" to keep a summit in frame. */
  imageClassName?: string;
  /** A silent clip instead of a photo (the first one is shown). */
  clips?: readonly VideoName[];
  portraitClip?: VideoName;
  pauseLabel?: string;
  playLabel?: string;

  breadcrumb?: ReactNode;
  actions?: ReactNode;
  /** Extra content under the intro (key facts, a price line). */
  children?: ReactNode;
  /** Pictures of your own in place of the single photo (a small collage, say). It fills the picture column. */
  media?: ReactNode;
  className?: string;
};

export function PageHero({ title, eyebrow, intro, note, size = 'compact', photo, imageUrl, imageAlt, imageClassName, clips, breadcrumb, actions, children, media, className }: PageHeroProps) {
  const tall = size === 'tall';
  const clip = clips && clips.length > 0 ? VIDEOS[clips[0]] : null;
  const hasPicture = Boolean(media || clip || imageUrl || photo);

  return (
    <section data-surface="dark" className={cn('group/section relative pb-5 pt-[5.25rem] md:pb-8 md:pt-28', className)}>
      <div className={cn('column grid items-center gap-x-10 gap-y-6', hasPicture && 'md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]')}>
        <div className="min-w-0">
          {breadcrumb && <div className="rise-in -mt-2 mb-2">{breadcrumb}</div>}
          {eyebrow && (
            <p className="rise-in flex items-center gap-2.5 text-[0.8125rem] font-medium text-sun on-world [animation-delay:60ms]">
              <span className="h-px w-5 bg-sun" aria-hidden="true" />
              {eyebrow}
            </p>
          )}
          <h1
            className={cn(
              'rise-in max-w-[20ch] font-display leading-[1.03] text-paper on-world [animation-delay:120ms]',
              eyebrow && 'mt-2.5',
              tall ? 'text-[clamp(2.2rem,5.4vw,3.6rem)]' : 'text-[clamp(2rem,4.6vw,3rem)]',
            )}
          >
            {title}
          </h1>
          {intro && <p className="rise-in mt-4 max-w-[34rem] text-[0.9688rem] leading-relaxed text-paper/90 on-world [animation-delay:180ms]">{intro}</p>}
          {note && <p className="rise-in mt-3 hidden font-script text-[1.35rem] leading-none text-sun on-world md:block [animation-delay:220ms]">{note}</p>}
          {children && <div className="rise-in mt-5 [animation-delay:240ms]">{children}</div>}
          {actions && <div className="rise-in mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 [animation-delay:280ms]">{actions}</div>}
        </div>

        {media ? (
          <div className="rise-in min-w-0 [animation-delay:200ms]">{media}</div>
        ) : hasPicture ? (
          // A set height from tablets up, so the picture always fills its column and lines up with what sits below.
          <div
            className={cn(
              'rise-in relative aspect-[16/10] w-full overflow-hidden rounded-[14px] ring-1 ring-white/10 [animation-delay:200ms] md:aspect-auto',
              tall ? 'md:h-[20rem] xl:h-[23rem]' : 'md:h-[18rem] xl:h-[21rem]',
            )}
          >
            {clip ? (
              <AutoVideo src={clip.src} poster={clip.poster} className="absolute inset-0 size-full object-cover" />
            ) : imageUrl ? (
              <Photo src={imageUrl} alt={imageAlt ?? ''} fill priority sizes="(min-width: 768px) 40rem, 100vw" className={cn('object-cover', imageClassName)} />
            ) : photo ? (
              <Photo name={photo} fill priority sizes="(min-width: 768px) 40rem, 100vw" className={cn('object-cover', imageClassName)} />
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
