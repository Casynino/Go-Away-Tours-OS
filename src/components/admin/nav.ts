import type { Permission } from '@/lib/permissions';

export type NavIcon = 'overview' | 'users' | 'settings';
export type NavItem = { href: string; label: string; icon: NavIcon; permission: Permission };

// One list drives the sidebar and the phone tab bar. Add a module here when its pages exist.
export const ADMIN_NAV: NavItem[] = [
  { href: '/admin', label: 'Overview', icon: 'overview', permission: 'dashboard.view' },
  { href: '/admin/users', label: 'Staff', icon: 'users', permission: 'users.manage' },
  { href: '/admin/settings', label: 'Settings', icon: 'settings', permission: 'settings.manage' },
];
