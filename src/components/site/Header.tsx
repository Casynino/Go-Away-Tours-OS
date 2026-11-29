import { getTranslations } from 'next-intl/server';
import { listDestinations } from '@/lib/catalog';
import { PHOTOS, type PhotoName } from '@/lib/media';
import { getSettings, whatsappLink } from '@/lib/settings';
import { ROUTES, type NavKey } from './nav';
import { SiteMenu, type MenuGroup, type MenuRow } from './SiteMenu';

/** The small photograph beside each page in the menus. */
const THUMBS: Record<Exclude<NavKey, 'home'>, PhotoName> = {
  safaris: 'lion-pride',
  kilimanjaro: 'kili-peak',
  zanzibar: 'zanzibar-beach-palms',
  dayTrips: 'manyara-lake',
  tours: 'safari-vehicle-grass',
  destinations: 'ngorongoro-view',
  travelGuide: 'kili-trail',
  faq: 'zebras-plain',
  howToUse: 'safari-vehicle-road',
  reviews: 'elephants-river',
  about: 'kili-forest',
  team: 'safari-vehicle-road',
  contact: 'dhow-sunset',
  plan: 'serengeti-balloons',
  requestQuote: 'giraffe-golden',
};

const TRIPS = ['safaris', 'kilimanjaro', 'zanzibar', 'dayTrips', 'tours'] as const satisfies readonly NavKey[];
const EXPLORE = ['destinations', 'travelGuide', 'faq', 'howToUse', 'reviews'] as const satisfies readonly NavKey[];
const COMPANY = ['about', 'team', 'contact'] as const satisfies readonly NavKey[];
const KNOW = ['travelGuide', 'faq', 'howToUse', 'reviews'] as const satisfies readonly NavKey[];

/**
 * Site header. Fixed and see-through over a hero, a slim solid bar once the page moves, so every page should
 * open with a hero (or its own top padding) underneath it.
 *
 * On laptops and wider: two wide panels ("Safaris & trips", "Destinations") with photo rows and a feature
 * card, and plain links for the rest. Below that: the burger and a full-screen menu. This server part only
 * gathers the words, the photos and the contact details; SiteMenu does the opening and closing.
 */
export async function Header() {
  const [t, common, settings, places] = await Promise.all([
    getTranslations('nav'),
    getTranslations('common'),
    getSettings(),
    listDestinations({ limit: 5 }),
  ]);
  const { company, site } = settings;

  const row = (key: Exclude<NavKey, 'home'>): MenuRow => ({
    href: ROUTES[key],
    label: t(key),
    hint: t(`hints.${key}`),
    image: PHOTOS[THUMBS[key]].src,
  });
  const rows = (keys: readonly Exclude<NavKey, 'home'>[]) => keys.map(row);

  // Destinations come from the database; with none published yet the panel simply lists the pages.
  const allPlaces: MenuRow = { ...row('destinations'), label: t('panel.allDestinations'), hint: t('panel.allDestinationsHint') };
  const placeRows: MenuRow[] = [
    ...places.map((place) => ({
      href: `${ROUTES.destinations}/${place.slug}`,
      label: place.name,
      hint: place.region ?? '',
      image: place.heroImageUrl ?? PHOTOS[THUMBS.destinations].src,
    })),
    allPlaces,
  ];

  const sheet: MenuGroup[] = [
    { title: t('panel.trips'), items: rows([...TRIPS, 'requestQuote']) },
    { title: t('panel.explore'), items: rows(EXPLORE) },
    { title: t('panel.company'), items: rows(COMPANY) },
  ];

  return (
    <SiteMenu
      labels={{
        home: t('homeLink'),
        primary: t('primaryLabel'),
        menu: t('menu'),
        open: t('panel.open'),
        close: t('close'),
        contact: t('contactLabel'),
        language: t('panel.language'),
        login: common('staffSignIn'),
        myTrips: common('myTrips'),
        back: common('back'),
      }}
      panels={[
        {
          id: 'trips',
          label: t('panel.tripsTrigger'),
          match: [ROUTES.safaris, ROUTES.kilimanjaro, ROUTES.zanzibar, ROUTES.dayTrips, ROUTES.tours, ROUTES.requestQuote],
          groups: [{ title: t('panel.trips'), items: rows([...TRIPS, 'requestQuote']), columns: 3 }],
          feature: {
            href: ROUTES.plan,
            kicker: t('panel.tripsKicker'),
            title: t('panel.tripsTitle'),
            action: t('plan'),
            image: PHOTOS['serengeti-balloons'].src,
          },
        },
        {
          id: 'places',
          label: t('destinations'),
          match: [ROUTES.destinations],
          groups: [
            { title: t('panel.places'), items: placeRows, columns: 2 },
            { title: t('panel.know'), items: rows(KNOW), columns: 1 },
          ],
          feature: {
            href: ROUTES.destinations,
            kicker: t('panel.placesKicker'),
            title: t('panel.placesTitle'),
            action: t('panel.allDestinations'),
            image: PHOTOS['kili-giraffes'].src,
          },
        },
      ]}
      links={[
        { href: ROUTES.travelGuide, label: t('travelGuide') },
        { href: ROUTES.about, label: t('about') },
        { href: ROUTES.contact, label: t('contact') },
      ]}
      sheet={sheet}
      plan={{ href: ROUTES.plan, label: t('plan') }}
      quote={{ href: ROUTES.requestQuote, label: t('requestQuote') }}
      contact={[
        company.phone ? { kind: 'phone' as const, href: `tel:${company.phone.replace(/[^\d+]/g, '')}`, label: t('call') } : null,
        (() => {
          const href = whatsappLink(settings, common('whatsapp.greeting', { name: company.name }));
          return href ? { kind: 'whatsapp' as const, href, label: t('whatsapp') } : null;
        })(),
        company.email ? { kind: 'email' as const, href: `mailto:${company.email}`, label: t('email') } : null,
      ].filter((item) => item !== null)}
      enabledLocales={site.enabledLocales}
    />
  );
}
