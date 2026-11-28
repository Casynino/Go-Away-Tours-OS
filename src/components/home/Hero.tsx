import type { CSSProperties } from 'react';
import { getTranslations } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import type { VideoName } from '@/lib/media';
import { VideoReel } from '@/components/media/VideoReel';
import { ButtonLink } from '@/components/site/ButtonLink';
import { ROUTES } from '@/components/site/nav';
import { HeroCaption } from './HeroCaption';
import styles from './home.module.css';

const CLIPS = ['savannah-aerial', 'lioness-walk', 'zebras', 'giraffe', 'zanzibar-coast'] as const satisfies readonly VideoName[];
const CAPTION_KEYS = ['savannah', 'lioness', 'zebras', 'giraffe', 'coast'] as const;
const LINES = ['line1', 'line2', 'line3'] as const;

/** Full-screen opening: the video reel, the brand line rising in line by line, and the three ways to start. */
export async function Hero({ nextId }: { nextId: string }) {
  const t = await getTranslations('home.hero');
  const nav = await getTranslations('nav');
  const c = await getTranslations('common');

  return (
    <section
      data-home-hero
      aria-labelledby="home-title"
      className="relative isolate flex min-h-[100dvh] flex-col justify-end overflow-hidden bg-night text-paper"
    >
      <VideoReel
        clips={CLIPS}
        portraitClip="elephant-portrait"
        hold={9}
        priority
        ticks
        overlayClassName="hero-scrim"
        pauseLabel={c('video.pause')}
        playLabel={c('video.play')}
        // On phones the tab bar covers the foot of the screen, so the control moves up under the header.
        controlClassName="right-4 top-[calc(4.75rem+env(safe-area-inset-top,0px))] md:top-auto md:bottom-7 md:right-6 lg:right-10"
      />

      {/* Where the journal is written from. A plain fact, set like a note in the margin. */}
      <p
        aria-hidden="true"
        className="rise-in absolute right-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))] top-28 z-10 hidden text-right text-[0.8125rem] leading-relaxed text-sand/80 lg:block"
        style={{ animationDelay: '900ms' }}
      >
        {t('place')}
        <span className="block tabular-nums text-paper/60">3°21′S&ensp;37°20′E</span>
      </p>

      <div className="pointer-events-none relative z-10 mx-auto w-full max-w-7xl px-safe pt-24 pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] md:pb-28 lg:px-10">
        <p className="rise-in mb-3 inline-block -rotate-2 font-script text-[1.6rem] leading-none text-sun md:text-[2rem]" style={{ animationDelay: '700ms' }}>
          {t('note')}
        </p>

        <h1 id="home-title" className="text-[clamp(2.6rem,8.2vw,6.75rem)] leading-[0.98]">
          {LINES.map((line, index) => (
            <span key={line} className={styles.line}>
              <span className={styles.lineInner} style={{ '--line-delay': `${120 + index * 140}ms` } as CSSProperties}>
                {t(line)}{' '}
              </span>
            </span>
          ))}
        </h1>

        <div className="mt-6 grid gap-x-10 gap-y-6 md:mt-8 lg:grid-cols-12 lg:items-end">
          <div className="rise-in lg:col-span-7" style={{ animationDelay: '620ms' }}>
            <p className="max-w-[34rem] text-[1.0625rem] leading-relaxed text-sand md:text-[1.1875rem]">{t('intro')}</p>
            <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
              <ButtonLink href={ROUTES.safaris}>
                {t('explore')}
                <ArrowRight className="size-4" aria-hidden="true" />
              </ButtonLink>
              <ButtonLink href={ROUTES.plan} variant="secondary" className="bg-night/25">
                {nav('plan')}
              </ButtonLink>
              <Link
                href={ROUTES.requestQuote}
                className="inline-flex min-h-11 items-center border-b border-paper/40 px-1 font-semibold text-paper transition-colors hover:border-sun sm:ml-3"
              >
                {nav('requestQuote')}
              </Link>
            </div>
          </div>

          <HeroCaption
            captions={CAPTION_KEYS.map((key) => t(`captions.${key}`))}
            portraitCaption={t('captions.elephant')}
            className="rise-in lg:col-span-5 lg:justify-end"
          />
        </div>
      </div>

      {/* Scroll cue, in the strip beside the reel's own control. */}
      <a
        href={`#${nextId}`}
        className="group absolute bottom-7 left-4 z-10 hidden min-h-11 items-center gap-4 text-[0.8125rem] text-sand/85 transition-colors hover:text-paper md:flex lg:left-[max(2.5rem,calc((100vw-80rem)/2+2.5rem))]"
      >
        <span className={styles.cue} aria-hidden="true" />
        {t('cue')}
      </a>
    </section>
  );
}
