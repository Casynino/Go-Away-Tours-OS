// Page metadata and structured data. Everything here is built from real records and settings:
// no ratings, review counts or prices are ever added unless they exist in the database.
import type { Metadata } from 'next';
import { routing, type AppLocale } from '@/i18n/routing';
import type { Settings } from '@/lib/settings';

export const SITE_NAME = 'Go Away Tours & Travel';

/** Public address of the site with no trailing slash. */
export const siteUrl = resolveSiteUrl();

function resolveSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (!configured && !vercelHost && process.env.NODE_ENV === 'production') {
    console.error(
      '[seo] NEXT_PUBLIC_SITE_URL is not set: canonical links, hreflang, social cards and the sitemap will point at localhost.',
    );
  }
  return (configured || (vercelHost ? `https://${vercelHost}` : 'http://localhost:3000')).replace(/\/+$/, '');
}

const OG_LOCALES: Record<AppLocale, string> = { en: 'en_GB', fr: 'fr_FR', de: 'de_DE', es: 'es_ES' };
// The picture shown when a link is shared: drawn at the size WhatsApp and social sites show large (1200 x 630),
// with the logo and the tagline in the middle so a small square crop still reads.
const SHARE_CARD = {
  url: '/brand/share-card.jpg',
  width: 1200,
  height: 630,
  type: 'image/jpeg',
  alt: 'Go Away Tours & Travel. Go where you feel most alive. Safaris, Kilimanjaro and Zanzibar.',
};

/** A page's own photograph for sharing: our own files are sent 1200 pixels wide, so they stay light enough to show. */
function shareImage(src: string): string {
  return src.startsWith('/media/') ? assetUrl(`/_next/image?url=${encodeURIComponent(src)}&w=1200&q=75`) : assetUrl(src);
}

function cleanPath(path: string): string {
  const withSlash = path.startsWith('/') ? path : `/${path}`;
  return withSlash === '/' ? '' : withSlash.replace(/\/+$/, '');
}

/** Path with the language prefix. English has none ("as-needed"): "/tours" vs "/fr/tours". */
export function localizedPath(locale: string, path: string): string {
  const clean = cleanPath(path);
  const prefix = locale === routing.defaultLocale ? '' : `/${locale}`;
  return `${prefix}${clean}` || '/';
}

/** Absolute URL of a page in one language. */
export function absoluteUrl(locale: string, path: string): string {
  const local = localizedPath(locale, path);
  return local === '/' ? siteUrl : `${siteUrl}${local}`;
}

/** Absolute URL of a file in /public or a stored image; full URLs are returned unchanged. */
export function assetUrl(src: string): string {
  return /^https?:\/\//.test(src) ? src : `${siteUrl}${src.startsWith('/') ? '' : '/'}${src}`;
}

/** hreflang map for one path: every language plus x-default (English). */
export function languageAlternates(path: string): Record<string, string> {
  const languages: Record<string, string> = {};
  for (const locale of routing.locales) languages[locale] = absoluteUrl(locale, path);
  languages['x-default'] = absoluteUrl(routing.defaultLocale, path);
  return languages;
}

function trimDescription(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  if (flat.length <= 160) return flat;
  const cut = flat.slice(0, 157);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 120))}…`;
}

export type BuildMetadataInput = {
  locale: string;
  /** Path without the language prefix, e.g. "/tours/lemosho-8-days". "/" for the home page. */
  path: string;
  /** Page title only; the layout appends the company name. */
  title: string;
  description: string;
  /** Path in /public or a full URL. Falls back to a site photograph. */
  image?: string | null;
  imageAlt?: string | null;
  noindex?: boolean;
  /**
   * Language the page's main content is actually written in, when it is not translated (catalog records
   * are English only for now). The canonical then points at that language's URL and no hreflang is
   * declared, so the other language URLs are not offered to search engines as translations.
   * Remove it for a record once a reviewed translation exists.
   */
  contentLocale?: string;
  /** "article" for travel guides. */
  type?: 'website' | 'article';
  publishedTime?: string | null;
  modifiedTime?: string | null;
};

/** Standard metadata for a public page: canonical, hreflang, Open Graph and Twitter card. */
export function buildMetadata(input: BuildMetadataInput): Metadata {
  const { locale, path, title, noindex = false, type = 'website' } = input;
  const description = trimDescription(input.description);
  const untranslated = input.contentLocale !== undefined;
  const url = absoluteUrl(input.contentLocale ?? locale, path);
  const card = input.image
    ? { url: shareImage(input.image), alt: input.imageAlt || title }
    : { ...SHARE_CARD, url: assetUrl(SHARE_CARD.url) };
  const ogLocale = OG_LOCALES[locale as AppLocale] ?? OG_LOCALES.en;
  const isHome = cleanPath(path) === '';
  // A shared link to the front page carries just the company name, so nothing is cut off.
  const socialTitle = isHome ? SITE_NAME : title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;

  return {
    // The home page uses its full title as written; inner pages go through the layout template.
    title: isHome ? { absolute: title } : title,
    description,
    alternates: untranslated ? { canonical: url } : { canonical: url, languages: languageAlternates(path) },
    // A page kept out of the index still lets crawlers follow its links to tours and guides.
    robots: noindex ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: {
      type,
      url,
      siteName: SITE_NAME,
      title: socialTitle,
      description,
      locale: ogLocale,
      alternateLocale: routing.locales.filter((l) => l !== locale).map((l) => OG_LOCALES[l]),
      images: [card],
      ...(type === 'article' && input.publishedTime ? { publishedTime: input.publishedTime } : {}),
      ...(type === 'article' && input.modifiedTime ? { modifiedTime: input.modifiedTime } : {}),
    },
    twitter: { card: 'summary_large_image', title: socialTitle, description, images: [card.url] },
  };
}

// ───────────────────────── JSON-LD ─────────────────────────

export type JsonLdData = Record<string, unknown>;

/** Drops empty strings, nulls and empty arrays so no blank property reaches search engines. */
function compact(data: JsonLdData): JsonLdData {
  const out: JsonLdData = {};
  for (const [key, value] of Object.entries(data)) {
    if (value === null || value === undefined || value === '') continue;
    if (Array.isArray(value) && value.length === 0) continue;
    out[key] = value;
  }
  return out;
}

const ORGANIZATION_ID = `${siteUrl}/#organization`;

/** The company, from Admin › Settings. Missing contact details are simply left out. */
export function organizationLd(settings: Settings): JsonLdData {
  const { company, social } = settings;
  return compact({
    '@context': 'https://schema.org',
    '@type': 'TravelAgency',
    '@id': ORGANIZATION_ID,
    name: company.name || SITE_NAME,
    slogan: company.tagline,
    url: siteUrl,
    logo: assetUrl('/brand/icon-512.png'),
    image: assetUrl(SHARE_CARD.url),
    telephone: company.phone,
    email: company.email,
    address: company.address
      ? { '@type': 'PostalAddress', streetAddress: company.address, addressCountry: 'TZ' }
      : undefined,
    openingHours: company.openingHours,
    areaServed: { '@type': 'Country', name: 'Tanzania' },
    sameAs: Object.values(social).filter(Boolean),
  });
}

export type BreadcrumbItem = { name: string; url: string };

/** `url` may be absolute or a site path that already carries its language prefix. */
export function breadcrumbLd(items: BreadcrumbItem[]): JsonLdData {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: assetUrl(item.url),
    })),
  };
}

export type TouristTripInput = {
  title: string;
  summary: string | null;
  description?: string | null;
  durationDays: number;
  startingPrice: string | null;
  startingCurrency: string;
  heroImageUrl: string | null;
  isBookable?: boolean;
  destinations?: Array<{ name: string }>;
  itinerary?: Array<{ dayNumber: number; title: string; description: string | null }>;
};

/**
 * A tour package. The Offer is written only when staff entered a real starting price. It carries no
 * `availability`: every request is confirmed by staff, so nothing is declared "in stock".
 */
export function touristTripLd(pkg: TouristTripInput, url: string): JsonLdData {
  const price = pkg.startingPrice !== null && Number(pkg.startingPrice) > 0 ? pkg.startingPrice : null;
  return compact({
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: pkg.title,
    description: pkg.summary || pkg.description || undefined,
    url,
    image: pkg.heroImageUrl ? assetUrl(pkg.heroImageUrl) : undefined,
    duration: `P${pkg.durationDays}D`,
    provider: { '@type': 'TravelAgency', '@id': ORGANIZATION_ID, name: SITE_NAME, url: siteUrl },
    itinerary:
      pkg.itinerary && pkg.itinerary.length > 0
        ? {
            '@type': 'ItemList',
            numberOfItems: pkg.itinerary.length,
            itemListElement: pkg.itinerary.map((day) =>
              compact({
                '@type': 'ListItem',
                position: day.dayNumber,
                name: day.title,
                description: day.description,
              }),
            ),
          }
        : undefined,
    about: pkg.destinations?.map((d) => ({ '@type': 'TouristDestination', name: d.name })),
    offers: price
      ? {
          '@type': 'Offer',
          price,
          priceCurrency: pkg.startingCurrency,
          url,
        }
      : undefined,
  });
}

/** Questions and answers exactly as published. Returns null when there are none (render nothing). */
export function faqPageLd(faqs: Array<{ question: string; answer: string }>): JsonLdData | null {
  if (faqs.length === 0) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };
}

export type ArticleInput = {
  title: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  publishedAt: string | null;
  updatedAt: string;
};

export function articleLd(guide: ArticleInput, url: string): JsonLdData {
  return compact({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: guide.title,
    description: guide.excerpt,
    image: guide.coverImageUrl ? assetUrl(guide.coverImageUrl) : undefined,
    datePublished: guide.publishedAt,
    dateModified: guide.updatedAt,
    mainEntityOfPage: url,
    author: { '@type': 'Organization', '@id': ORGANIZATION_ID, name: SITE_NAME },
    publisher: {
      '@type': 'Organization',
      '@id': ORGANIZATION_ID,
      name: SITE_NAME,
      logo: { '@type': 'ImageObject', url: assetUrl('/brand/icon-512.png') },
    },
  });
}
