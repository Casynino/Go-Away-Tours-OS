import type { Role } from '@prisma/client';

// One list of what each staff role may do. Pages hide what a role cannot use,
// and every server action checks the same list again before touching data.
export const PERMISSIONS = [
  'dashboard.view',
  'tours.manage',
  'destinations.manage',
  'content.manage',
  'bookings.manage', // every booking
  'bookings.assigned', // only bookings assigned to me
  'inquiries.manage', // every inquiry
  'inquiries.assigned', // only inquiries assigned to me
  'customers.view',
  'staff.assign', // hand work to staff members
  'payments.record', // write down money received or returned, and cancel a wrong entry
  'reports.view', // money and booking reports
  'users.manage', // staff accounts and roles
  'settings.manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const STAFF_ROLES = ['SUPER_ADMIN', 'MANAGER', 'BOOKING_STAFF', 'CONTENT_MANAGER'] as const satisfies readonly Role[];
export type StaffRole = (typeof STAFF_ROLES)[number];

const ROLE_PERMISSIONS: Record<StaffRole, readonly Permission[]> = {
  SUPER_ADMIN: PERMISSIONS,
  MANAGER: [
    'dashboard.view',
    'tours.manage',
    'destinations.manage',
    'content.manage',
    'bookings.manage',
    'inquiries.manage',
    'customers.view',
    'staff.assign',
    'payments.record',
    'reports.view',
  ],
  BOOKING_STAFF: ['dashboard.view', 'bookings.assigned', 'inquiries.assigned', 'customers.view'],
  CONTENT_MANAGER: ['dashboard.view', 'tours.manage', 'destinations.manage', 'content.manage'],
};

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  MANAGER: 'Manager',
  BOOKING_STAFF: 'Booking Staff',
  CONTENT_MANAGER: 'Content Manager',
  CUSTOMER: 'Customer',
};

export const ROLE_SUMMARIES: Record<StaffRole, string> = {
  SUPER_ADMIN: 'Everything, including staff accounts and settings.',
  MANAGER: 'Tours, bookings, customers, inquiries and assigning work.',
  BOOKING_STAFF: 'Inquiries, quotations and bookings assigned to them.',
  CONTENT_MANAGER: 'Website content, destinations, packages and images.',
};

export function isStaffRole(role: Role): role is StaffRole {
  return (STAFF_ROLES as readonly Role[]).includes(role);
}

export function can(role: Role, permission: Permission): boolean {
  return isStaffRole(role) && ROLE_PERMISSIONS[role].includes(permission);
}
