// Public routes and how the navigation groups them. Labels live in messages/<locale>/nav.json under the same keys.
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
  reviews: '/testimonials',
  contact: '/contact',
  plan: '/plan-your-trip',
  requestQuote: '/request-quote',
} as const;

export type NavKey = keyof typeof ROUTES;

/** Always visible in the desktop header. */
export const PRIMARY_NAV = ['safaris', 'kilimanjaro', 'zanzibar', 'destinations'] as const satisfies readonly NavKey[];

/** The "More" panel. */
export const MORE_GROUPS = [
  { id: 'trips', items: ['dayTrips', 'tours'] },
  { id: 'know', items: ['travelGuide', 'faq', 'reviews'] },
  { id: 'company', items: ['about', 'team', 'contact'] },
] as const satisfies readonly { id: string; items: readonly NavKey[] }[];

export const FOOTER_GROUPS = [
  { id: 'trips', items: ['safaris', 'kilimanjaro', 'zanzibar', 'dayTrips', 'tours', 'destinations'] },
  { id: 'planning', items: ['plan', 'requestQuote', 'travelGuide', 'faq'] },
  { id: 'company', items: ['about', 'team', 'reviews', 'contact'] },
] as const satisfies readonly { id: string; items: readonly NavKey[] }[];

/** `pathname` is the path without the language prefix (usePathname from "@/i18n/navigation"). */
export function isActivePath(pathname: string, href: string) {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}
