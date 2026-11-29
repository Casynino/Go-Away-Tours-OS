import { navFor } from '@/components/admin/nav';
import { AdminShell } from '@/components/admin/shell/AdminShell';
import { requireStaff } from '@/lib/auth';
import { ROLE_LABELS } from '@/lib/permissions';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff('dashboard.view');
  return (
    <AdminShell groups={navFor(user.role)} user={{ name: user.name, role: ROLE_LABELS[user.role] }}>
      {children}
    </AdminShell>
  );
}
