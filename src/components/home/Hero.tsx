import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { VideoName } from '@/lib/media';
import { Scrim } from '@/components/media/Scrim';
import { VideoReel } from '@/components/media/VideoReel';
import { ButtonLink } from '@/components/site/ButtonLink';
import { ROUTES } from '@/components/site/nav';
import { HeroCaption } from './HeroCaption';
import styles from './home.module.css';

const CLIPS = ['savannah-aerial', 'lioness-walk', 'zebras', 'giraffe', 'zanzibar-coast'] as const satisfies readonly VideoName[];
const CAPTION_KEYS = ['savannah', 'lioness', 'zebras', 'giraffe', 'coast'] as const;
const LINES = ['line1', 'line2', 'line3'] as const;

/** The opening: the video reel in full view, the brand line rising in line by line, and the ways to start. */
export async function Hero({ nextId }: { nextId: string }) {
  const t = await getTranslations('home.hero');
  const nav = await getTranslations('nav');
  const c = await getTranslations('common');

  return (
    <section
      data-home-hero
      aria-labelledby="home-title"
      // Phones and tablets stop a little short of the screen, so the row of trip kinds below peeks in.
      className="relative isolate flex min-h-[calc(100svh-6.25rem)] flex-col justify-end overflow-hidden rounded-b-[28px] bg-night text-paper lg:min-h-[100dvh] lg:rounded-b-[32px]"
    >
      <VideoReel
        clips={CLIPS}
        portraitClip="elephant-portrait"
        hold={9}
        priority
        ticks
        // The footage stays clear; only the corner the words stand in is shaded.
        scrim="corner"
        pauseLabel={c('video.pause')}
        playLabel={c('video.play')}
        controlClassName="bottom-4 right-5 md:bottom-7 md:right-7 lg:right-[max(3.5rem,calc((100vw-80rem)/2+2.5rem))]"
      />
      {/* A light shade under the header, so the logo and menu read on a bright sky. */}
      <Scrim kind="head" className="z-[1] h-28" />

      {/* The same gutter and column as the sheets below, so the words line up with theirs. */}
      <div className="gutter-x pointer-events-none relative z-10 w-full pb-5 pt-24 md:pb-24 lg:pb-28">
        <div className="mx-auto max-w-7xl px-4 lg:px-10">
        <p className="rise-in mb-2.5 inline-block -rotate-2 font-script text-[1.6rem] leading-none text-sun md:mb-3 md:text-[2rem]" style={{ animationDelay: '700ms' }}>
          {t('note')}
        </p>

        <h1 id="home-title" className="text-[clamp(2.75rem,12vw,3.5rem)] leading-[0.98] md:text-[clamp(4rem,8.2vw,6.75rem)]">
          {LINES.map((line, index) => (
            <span key={line} className={styles.line}>
              <span className={styles.lineInner} style={{ '--line-delay': `${120 + index * 140}ms` } as CSSProperties}>
                {t(line)}{' '}
              </span>
            </span>
          ))}
        </h1>

        <div className="mt-4 grid gap-x-10 gap-y-5 md:mt-7 lg:grid-cols-12 lg:items-end">
          <div className="rise-in lg:col-span-7" style={{ animationDelay: '620ms' }}>
            <p className="max-w-[34rem] text-base leading-relaxed text-paper/95 md:text-[1.1875rem]">{t('intro')}</p>
            <div className="pointer-events-auto mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 md:mt-6">
              <ButtonLink href={ROUTES.safaris} tone="night">
                {t('explore')}
                <ArrowRight className="size-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href={ROUTES.plan} variant="secondary" tone="night" className="!border-paper/45 bg-night/30 hover:!border-paper/80">
                {nav('plan')}
              </ButtonLink>
              <Link
                href={ROUTES.requestQuote}
                className="hidden min-h-11 items-center border-b border-paper/50 px-1 font-semibold text-paper transition-colors hover:border-sun sm:ml-3 sm:inline-flex"
              >
                {nav('requestQuote')}
              </Link>
            </div>
          </div>

          <HeroCaption
            captions={CAPTION_KEYS.map((key) => t(`captions.${key}`))}
            portraitCaption={t('captions.elephant')}
            // Kept clear of the reel's pause button, which shares this strip on phones.
            className="rise-in max-w-[calc(100%-4rem)] lg:col-span-5 lg:max-w-none lg:justify-end"
          />
        </div>
        </div>
      </div>

      {/* Scroll cue, in the strip beside the reel's own control. */}
      <a
        href={`#${nextId}`}
        className="group absolute bottom-7 left-7 z-10 hidden min-h-11 items-center gap-4 text-[0.8125rem] text-paper/90 transition-colors hover:text-paper md:flex lg:left-[max(3.5rem,calc((100vw-80rem)/2+2.5rem))]"
      >
        <span className={styles.cue} aria-hidden="true" />
        {t('cue')}
      </a>
    </section>
  );
}
