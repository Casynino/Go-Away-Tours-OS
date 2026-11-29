import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { listDestinations } from '@/lib/catalog';
import { asFailureCode, issueFormToken, verifySent } from '@/lib/enquiries';
import { absoluteUrl, breadcrumbLd, buildMetadata } from '@/lib/seo';
import { getSettings } from '@/lib/settings';
import { routing } from '@/i18n/routing';
import { JsonLd } from '@/components/seo/JsonLd';
import { PageHero } from '@/components/media/PageHero';
import { Breadcrumbs } from '@/components/site/Breadcrumbs';
import { Section } from '@/components/site/Section';
import { Confirmation } from '@/components/enquiries/Confirmation';
import { TripPlanner } from '@/components/enquiries/TripPlanner';
import { sendTripPlan, sendTripPlanPlain } from './actions';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

const DAY_MS = 24 * 60 * 60 * 1000;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'planner' });
  return buildMetadata({ locale, path: '/plan-your-trip', title: t('meta.title'), description: t('meta.description') });
}

export default async function PlanYourTripPage({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);

  const [query, t, f, m, settings, places] = await Promise.all([
    searchParams,
    getTranslations('planner'),
    getTranslations('forms'),
    getTranslations('meta'),
    getSettings(),
    // The planner still works from free text if the list of places cannot be read.
    listDestinations().catch((error: unknown) => {
      console.error('Planner: destinations could not be loaded:', error instanceof Error ? error.name : 'unknown error');
      return [];
    }),
  ]);

  // A plain form post comes back here with the outcome in the address.
  const sent = verifySent('planner', query.sent, query.sig) ? query.sent : null;
  const failed = asFailureCode(typeof query.failed === 'string' ? query.failed : undefined);

  // Arriving from a destination page ("Plan a trip here"): that place starts ticked. Only a slug we really have.
  const wanted = typeof query.destination === 'string' ? query.destination : '';
  const preselected = places.some((place) => place.slug === wanted) ? [wanted] : [];

  // The date pickers offer the same window the server accepts: from yesterday (time zones) to three years ahead.
  const now = new Date();
  const minDate = new Date(now.getTime() - DAY_MS).toISOString().slice(0, 10);
  const maxDate = new Date(Date.UTC(now.getUTCFullYear() + 3, now.getUTCMonth(), now.getUTCDate())).toISOString().slice(0, 10);

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
          { name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') },
          { name: t('hero.crumb'), url: absoluteUrl(locale, '/plan-your-trip') },
        ])}
      />

      {/* On phones the header is words only, so the first step is on the first screen. */}
      <PageHero
        photo="giraffes-balloon"
        eyebrow={t('hero.eyebrow')}
        title={t('hero.title')}
        intro={t('hero.intro')}
        note={t('hero.note')}
        breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: t('hero.crumb') }]} />}
        className="max-md:pb-3 max-md:[&>div>div:nth-child(2)]:hidden max-md:[&_nav]:hidden max-md:[&_p]:hidden max-md:[&_h1]:!mt-0 max-md:[&_h1]:!text-[1.75rem]"
      />

      <Section space="none" id="planner" className="scroll-mt-20 pb-12 md:pb-16">
        {sent ? (
          <Confirmation kind="planner" reference={sent} className="mx-auto max-w-3xl" />
        ) : (
          <TripPlanner
            locale={locale}
            token={issueFormToken('planner')}
            send={sendTripPlan}
            sendPlain={sendTripPlanPlain}
            failure={failed ? f(`status.${failed}`) : undefined}
            destinations={places.map((place) => ({ slug: place.slug, name: place.name, imageUrl: place.heroImageUrl }))}
            initialDestinations={preselected}
            currencies={settings.commerce.enabledCurrencies}
            defaultCurrency={settings.commerce.defaultCurrency}
            minDate={minDate}
            maxDate={maxDate}
          />
        )}
      </Section>
    </>
  );
}
