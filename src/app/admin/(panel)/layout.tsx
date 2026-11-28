import Link from 'next/link';
import { LogOut } from 'lucide-react';
import { AdminNav_items } from './nav-items';
import { SideNav, TabBar } from '@/components/admin/AdminNav';
import { Logo } from '@/components/brand/Logo';
import { Scene } from '@/components/brand/Scene';
import { requireStaff } from '@/lib/auth';
import { ROLE_LABELS } from '@/lib/permissions';
import { staffLogout } from '../login/actions';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireStaff('dashboard.view');
  const items = AdminNav_items(user.role);
  const initials = user.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15.5rem_minmax(0,1fr)]">
      <Scene dim />

      {/* Sidebar: tablets and up */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r hairline bg-night/55 px-4 py-5 backdrop-blur-xl md:flex">
        <Link href="/admin" className="mb-6 block px-2">
          <Logo className="h-[4.5rem] w-auto" priority />
        </Link>
        <SideNav items={items} />
        <div className="mt-auto border-t hairline pt-4">
          <div className="flex items-center gap-3 px-1">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-teal text-sm font-bold text-paper">{initials}</span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-paper">{user.name}</p>
              <p className="truncate text-xs text-mist">{ROLE_LABELS[user.role]}</p>
            </div>
          </div>
          <form action={staffLogout} className="mt-3">
            <button className="flex min-h-10 w-full items-center gap-2 rounded-[10px] px-3 text-sm font-medium text-mist hover:bg-white/5 hover:text-paper">
              <LogOut className="size-4" aria-hidden /> Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Top bar: phones only */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b hairline bg-night/85 px-safe pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-xl md:hidden">
          <Link href="/admin">
            <Logo className="h-11 w-auto" priority />
          </Link>
          <form action={staffLogout}>
            <button aria-label="Sign out" className="grid size-11 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-paper">
              <LogOut className="size-5" aria-hidden />
            </button>
          </form>
        </header>

        <main className="mx-auto w-full max-w-6xl px-safe pb-tabbar pt-6 md:px-8 md:pb-12 md:pt-9">{children}</main>
      </div>

      <TabBar items={items} />
    </div>
  );
}
