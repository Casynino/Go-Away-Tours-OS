import type { MetadataRoute } from 'next';
import { getAllPublishedSlugs, type PublishedSlugs } from '@/lib/catalog';
import { absoluteUrl, languageAlternates } from '@/lib/seo';
import { routing } from '@/i18n/routing';
import { HOW_TOPICS } from '@/components/how/topics';

// Rebuilt at most once an hour; admin changes also refresh the catalog cache it reads from.
export const revalidate = 3600;

type Frequency = NonNullable<MetadataRoute.Sitemap[number]['changeFrequency']>;

// The public pages in docs/DESIGN.md section 6. /account is not built yet and is left out.
const STATIC_ROUTES: Array<{ path: string; priority: number; changeFrequency: Frequency }> = [
  { path: '/', priority: 1, changeFrequency: 'weekly' },
  { path: '/safaris', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/kilimanjaro', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/zanzibar', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/day-trips', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/tours', priority: 0.9, changeFrequency: 'weekly' },
  { path: '/destinations', priority: 0.8, changeFrequency: 'weekly' },
  { path: '/plan-your-trip', priority: 0.8, changeFrequency: 'monthly' },
  { path: '/request-quote', priority: 0.7, changeFrequency: 'monthly' },
  { path: '/travel-guide', priority: 0.7, changeFrequency: 'weekly' },
  { path: '/about', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/team', priority: 0.5, changeFrequency: 'monthly' },
  ...HOW_TOPICS.map((topic) => ({ path: `/how-we-work/${topic.key}`, priority: 0.4, changeFrequency: 'monthly' as const })),
  { path: '/faq', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/how-to-use', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/testimonials', priority: 0.5, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.6, changeFrequency: 'monthly' },
];

/** One sitemap entry per language for a path, each listing all its language versions. */
function entries(
  path: string,
  options: { priority: number; changeFrequency: Frequency; lastModified?: string },
): MetadataRoute.Sitemap {
  const languages = languageAlternates(path);
  return routing.locales.map((locale) => ({
    url: absoluteUrl(locale, path),
    lastModified: options.lastModified,
    changeFrequency: options.changeFrequency,
    priority: options.priority,
    alternates: { languages },
  }));
}

/**
 * Tours, destinations and guides are written in English only, so only their English address is listed,
 * with no language alternates (their other-language URLs point their canonical at the English page).
 * Switch a section back to `entries` once its records have reviewed translations.
 */
function englishOnly(
  path: string,
  options: { priority: number; changeFrequency: Frequency; lastModified?: string },
): MetadataRoute.Sitemap {
  return [
    {
      url: absoluteUrl(routing.defaultLocale, path),
      lastModified: options.lastModified,
      changeFrequency: options.changeFrequency,
      priority: options.priority,
    },
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let slugs: PublishedSlugs = { packages: [], destinations: [], guides: [] };
  try {
    slugs = await getAllPublishedSlugs();
  } catch (error) {
    // The fixed pages are still worth listing when the database cannot be reached.
    console.error('[sitemap] Could not read published content.', error);
  }

  return [
    ...STATIC_ROUTES.flatMap((route) => entries(route.path, route)),
    ...slugs.packages.flatMap((p) =>
      englishOnly(`/tours/${p.slug}`, { priority: 0.8, changeFrequency: 'weekly', lastModified: p.updatedAt }),
    ),
    ...slugs.destinations.flatMap((d) =>
      englishOnly(`/destinations/${d.slug}`, { priority: 0.7, changeFrequency: 'monthly', lastModified: d.updatedAt }),
    ),
    ...slugs.guides.flatMap((g) =>
      englishOnly(`/travel-guide/${g.slug}`, { priority: 0.6, changeFrequency: 'monthly', lastModified: g.updatedAt }),
    ),
  ];
}
