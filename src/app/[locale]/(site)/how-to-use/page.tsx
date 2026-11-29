// "How to use": the short film of a request becoming a confirmed trip, and the same steps in words for the
// visitor. Text: messages/<language>/how.json under "use". The film is in English and is fetched only on play.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { H2, QUIET } from '@/components/destinations/world';
import { JsonLd } from '@/components/seo/JsonLd';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { HowToVideo } from '@/components/site/HowToVideo';
import { ROUTES } from '@/components/site/nav';
import { NudgeArrow } from '@/components/site/NudgeArrow';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ locale: string }> };

const STEPS = ['choose', 'send', 'read', 'price', 'confirm', 'mine'] as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const how = await getTranslations({ locale, namespace: 'how' });
  return buildMetadata({ locale, path: ROUTES.howToUse, title: how('use.title'), description: how('use.intro') });
}

export default async function HowToUsePage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const [how, meta, nav, account] = await Promise.all([getTranslations('how'), getTranslations('meta'), getTranslations('nav'), getTranslations('account')]);

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: meta('breadcrumbHome'), url: absoluteUrl(locale, '/') },
          { name: nav('howToUse'), url: absoluteUrl(locale, ROUTES.howToUse) },
        ])}
      />

      {/* Phones read title, film, steps. From laptops up the film stands beside the words and stays in view. */}
      <div className="column grid gap-6 pb-12 pt-[5.25rem] md:pb-16 md:pt-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-12">
        <header>
          <Breadcrumbs items={[{ label: meta('breadcrumbHome'), href: '/' }, { label: nav('howToUse') }]} />
          <h1 className="mt-4 font-display text-[clamp(2rem,5.4vw,3.25rem)] leading-[1.08] text-paper on-world">{how('use.title')}</h1>
          <p className="mt-3 max-w-[34rem] text-[0.9688rem] leading-[1.7] text-paper/90 on-world">{how('use.intro')}</p>
        </header>

        <figure className="mx-auto w-full max-w-[19rem] sm:max-w-[22rem] lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <video
            src="/media/video/how-to-use.mp4"
            poster="/media/video/how-to-use.jpg"
            controls
            playsInline
            preload="none"
            aria-label={how('use.film')}
            className="aspect-[9/16] w-full rounded-[16px] border border-paper/12 bg-night shadow-[0_28px_60px_-28px_rgb(0_0_0/0.85)]"
          />
          <figcaption className="mt-2.5 text-center text-[0.8125rem] text-paper/75 on-world">{how('use.note')}</figcaption>
        </figure>

        <section aria-labelledby="steps" className="lg:col-start-1">
          <h2 id="steps" className={H2}>
            {how('use.steps')}
          </h2>
          <ol className="mt-4 grid gap-2.5 sm:auto-rows-fr sm:grid-cols-2">
            {STEPS.map((step, i) => (
              <li key={step} className="glass flex gap-3 p-4">
                <span aria-hidden className="font-display text-[1.5rem] leading-none text-sun">{i + 1}</span>
                <div>
                  <h3 className="font-display text-[1.15rem] leading-tight text-paper">{how(`use.step.${step}.title`)}</h3>
                  <p className="mt-1.5 text-[0.9rem] leading-relaxed text-sand">{how(`use.step.${step}.body`)}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href={ROUTES.requestQuote} className="group inline-flex min-h-11 items-center gap-2.5 text-[0.95rem] font-semibold text-sun on-world">
              {nav('requestQuote')}
              <NudgeArrow />
            </Link>
            <Link href="/account/login" className={QUIET}>
              {account('meta.login')}
            </Link>
            <HowToVideo label={account('video.watch')} title={account('video.title')} closeLabel={account('video.close')} />
          </div>
        </section>
      </div>
    </>
  );
}
