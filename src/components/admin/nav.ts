import { can, type Permission } from '@/lib/permissions';
import type { Role } from '@prisma/client';

export type NavIcon =
  | 'overview'
  | 'requests'
  | 'bookings'
  | 'inquiries'
  | 'customers'
  | 'website'
  | 'trips'
  | 'destinations'
  | 'faqs'
  | 'guides'
  | 'reviews'
  | 'team'
  | 'reports'
  | 'admin'
  | 'staff'
  | 'settings';
export type NavItem = { href: string; label: string; icon: NavIcon; permissions: Permission[] };
/** A group without a label is shown as plain rows. */
export type NavGroup = { key: string; label?: string; icon?: NavIcon; items: NavItem[] };

// One list drives the sidebar, the phone's tab bar and its menu. Add a page here when it exists.
const CONTENT: Permission[] = ['tours.manage', 'destinations.manage', 'content.manage'];
const GROUPS: NavGroup[] = [
  { key: 'main', items: [{ href: '/admin', label: 'Overview', icon: 'overview', permissions: ['dashboard.view'] }] },
  {
    key: 'requests',
    label: 'Requests',
    icon: 'requests',
    items: [
      { href: '/admin/bookings', label: 'Bookings', icon: 'bookings', permissions: ['bookings.manage', 'bookings.assigned'] },
      { href: '/admin/inquiries', label: 'Inquiries', icon: 'inquiries', permissions: ['inquiries.manage', 'inquiries.assigned'] },
      { href: '/admin/customers', label: 'Customers', icon: 'customers', permissions: ['customers.view'] },
    ],
  },
  {
    key: 'website',
    label: 'Website',
    icon: 'website',
    items: [
      { href: '/admin/content', label: 'All sections', icon: 'website', permissions: CONTENT },
      { href: '/admin/content/trips', label: 'Trips', icon: 'trips', permissions: ['tours.manage'] },
      { href: '/admin/content/destinations', label: 'Destinations', icon: 'destinations', permissions: ['destinations.manage'] },
      { href: '/admin/content/faqs', label: 'Questions', icon: 'faqs', permissions: ['content.manage'] },
      { href: '/admin/content/guides', label: 'Travel guides', icon: 'guides', permissions: ['content.manage'] },
      { href: '/admin/content/reviews', label: 'Reviews', icon: 'reviews', permissions: ['content.manage'] },
      { href: '/admin/content/team', label: 'Team', icon: 'team', permissions: ['content.manage'] },
    ],
  },
  { key: 'business', items: [{ href: '/admin/reports', label: 'Reports', icon: 'reports', permissions: ['reports.view'] }] },
  {
    key: 'admin',
    label: 'Admin',
    icon: 'admin',
    items: [
      { href: '/admin/users', label: 'Staff', icon: 'staff', permissions: ['users.manage'] },
      { href: '/admin/settings', label: 'Settings', icon: 'settings', permissions: ['settings.manage'] },
    ],
  },
];

/** The sections this role may open. */
export function navFor(role: Role): NavGroup[] {
  return GROUPS.map((group) => ({ ...group, items: group.items.filter((item) => item.permissions.some((p) => can(role, p))) })).filter((g) => g.items.length > 0);
}

/** The page a path belongs to: the longest match, and Overview only for itself. */
export function activeItem(items: NavItem[], pathname: string): NavItem | undefined {
  return items
    .filter((item) => pathname === item.href || (item.href !== '/admin' && pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

const TAB_ORDER = ['/admin', '/admin/bookings', '/admin/inquiries', '/admin/content', '/admin/reports', '/admin/customers'];

/** Up to four pages for the phone's bottom bar; the fifth place opens the full menu. */
export function phoneTabs(items: NavItem[]): NavItem[] {
  return TAB_ORDER.flatMap((href) => items.find((item) => item.href === href) ?? []).slice(0, 4);
}

/** One level up, used when there is no history to go back to. */
export function parentPath(pathname: string): string {
  const parts = pathname.split('/').filter(Boolean);
  parts.pop();
  if (parts.at(-1) === 'receipts') parts.pop();
  return parts.length > 1 ? `/${parts.join('/')}` : '/admin';
}
