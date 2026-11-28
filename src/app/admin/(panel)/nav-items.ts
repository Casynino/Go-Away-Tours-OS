import type { Role } from '@prisma/client';
import { ADMIN_NAV } from '@/components/admin/nav';
import { can } from '@/lib/permissions';

/** The sections this role may open. */
export function AdminNav_items(role: Role) {
  return ADMIN_NAV.filter((item) => can(role, item.permission));
}
