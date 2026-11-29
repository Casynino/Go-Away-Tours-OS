// One page for each of the four facts on the home page: a picture, three short explanations with pictures,
// the way to plan a trip, and the other three. Text: messages/<language>/how.json. Only plain facts.

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { JsonLd } from '@/components/seo/JsonLd';
import { PageHero } from '@/components/media/PageHero';
import { Photo } from '@/components/media/Photo';
import { Reveal } from '@/components/motion/Reveal';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { ROUTES } from '@/components/site/nav';
import { NudgeArrow } from '@/components/site/NudgeArrow';
import { H2, QUIET } from '@/components/destinations/world';
import { TopicCard } from '@/components/how/TopicCard';
import { HOW_TOPICS, PART_KEYS } from '@/components/how/topics';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ locale: string; topic: string }> };

const TIERS = ['BUDGET', 'STANDARD', 'MID_RANGE', 'LUXURY'] as const;
const find = (key: string) => HOW_TOPICS.find((topic) => topic.key === key);

export const dynamicParams = false;
export function generateStaticParams() {
  return HOW_TOPICS.map((topic) => ({ topic: topic.key }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, topic: key } = await params;
  const topic = find(key);
  if (!topic || !hasLocale(routing.locales, locale)) return {};
  const [home, how] = await Promise.all([getTranslations({ locale, namespace: 'home' }), getTranslations({ locale, namespace: 'how' })]);
  return buildMetadata({ locale, path: `/how-we-work/${topic.key}`, title: home(`why.items.${topic.key}.title`), description: how(`topics.${topic.key}.meta`) });
}

export default async function HowPage({ params }: Props) {
  const { locale, topic: key } = await params;
  const topic = find(key);
  if (!topic || !hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [how, home, meta, nav, planner] = await Promise.all([getTranslations('how'), getTranslations('home'), getTranslations('meta'), getTranslations('nav'), getTranslations('planner')]);
  const title = home(`why.items.${topic.key}.title`);

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: meta('breadcrumbHome'), url: absoluteUrl(locale, '/') },
          { name: nav('about'), url: absoluteUrl(locale, '/about') },
          { name: title, url: absoluteUrl(locale, `/how-we-work/${topic.key}`) },
        ])}
      />

      <PageHero
        photo={topic.photo}
        eyebrow={how('eyebrow')}
        title={title}
        intro={how(`topics.${topic.key}.lead`)}
        breadcrumb={<Breadcrumbs items={[{ label: meta('breadcrumbHome'), href: '/' }, { label: nav('about'), href: '/about' }, { label: title }]} />}
        actions={
          <>
            <Link href={ROUTES.plan} className="group inline-flex min-h-11 items-center gap-2.5 text-[0.95rem] font-semibold text-sun on-world">
              {how('plan')}
              <NudgeArrow />
            </Link>
            <Link href={ROUTES.contact} className={QUIET}>
              {how('contact')}
            </Link>
          </>
        }
      />

      <div className="space-y-10 pb-12 pt-3 sm:space-y-14">
        {topic.key === 'comfort' && (
          <section aria-labelledby="levels" className="column">
            <h2 id="levels" className={H2}>
              {how('levels')}
            </h2>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 sm:gap-3 lg:grid-cols-4">
              {TIERS.map((tier) => (
                <li key={tier} className="glass p-4">
                  <h3 className="font-display text-[1.15rem] leading-tight text-sun">{meta(`enums.accommodationTier.${tier}`)}</h3>
                  <p className="mt-1.5 text-[0.9rem] leading-relaxed text-paper/90">{planner(`style.tiers.${tier}`)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="column grid gap-5 sm:gap-8">
          {PART_KEYS.map((part, i) => (
            <Reveal key={part}>
              <article className="glass grid overflow-hidden md:grid-cols-2">
                <span className={`relative block aspect-[16/10] md:aspect-auto md:min-h-[18rem] ${i % 2 ? 'md:order-last' : ''}`}>
                  <Photo name={topic.parts[i]} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
                </span>
                <div className="self-center p-5 sm:p-8">
                  <h2 className="font-display text-[1.35rem] leading-tight text-paper sm:text-[1.65rem]">{how(`topics.${topic.key}.parts.${part}.title`)}</h2>
                  <p className="mt-2.5 max-w-[34rem] text-[0.9688rem] leading-[1.7] text-sand">{how(`topics.${topic.key}.parts.${part}.body`)}</p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <section aria-labelledby="more" className="column">
          <h2 id="more" className={H2}>
            {how('more')}
          </h2>
          {/* One swipe row on phones, three side by side from tablets up: all the same size. */}
          <ul className="mt-4 flex snap-x gap-2.5 overflow-x-auto [scrollbar-width:none] sm:gap-3 md:grid md:grid-cols-3 md:overflow-visible [&::-webkit-scrollbar]:hidden">
            {HOW_TOPICS.filter((other) => other.key !== topic.key).map((other) => (
              <li key={other.key} className="w-[62%] shrink-0 snap-start sm:w-[44%] md:w-auto">
                <TopicCard topic={other} title={home(`why.items.${other.key}.title`)} open={how('open')} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
