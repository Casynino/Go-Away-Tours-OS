// Public routes. Labels live in messages/<locale>/nav.json under the same keys (one-line descriptions under `hints`).
// The header's menus are put together in Header.tsx; the footer's groups are below.
export const ROUTES = {
  home: '/',
  safaris: '/safaris',
  kilimanjaro: '/kilimanjaro',
  zanzibar: '/zanzibar',
  destinations: '/destinations',
  dayTrips: '/day-trips',
  tours: '/tours',
  travelGuide: '/travel-guide',
  about: '/about',
  team: '/team',
  faq: '/faq',
  howToUse: '/how-to-use',
  reviews: '/testimonials',
  contact: '/contact',
  plan: '/plan-your-trip',
  requestQuote: '/request-quote',
} as const;

export type NavKey = keyof typeof ROUTES;

export const FOOTER_GROUPS = [
  { id: 'trips', items: ['safaris', 'kilimanjaro', 'zanzibar', 'dayTrips', 'tours', 'destinations'] },
  { id: 'planning', items: ['plan', 'requestQuote', 'travelGuide', 'faq', 'howToUse'] },
  { id: 'company', items: ['about', 'team', 'reviews', 'contact'] },
] as const satisfies readonly { id: string; items: readonly NavKey[] }[];

/** `pathname` is the path without the language prefix (usePathname from "@/i18n/navigation"). */
export function isActivePath(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}
