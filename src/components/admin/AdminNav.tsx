'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, Settings, UsersRound, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { NavIcon, NavItem } from './nav';

const ICONS: Record<NavIcon, LucideIcon> = { overview: LayoutDashboard, users: UsersRound, settings: Settings };

function isActive(pathname: string, href: string) {
  return href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
}

/** Sidebar list on tablets and desktops. */
export function SideNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin sections" className="flex flex-col gap-1">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex min-h-11 items-center gap-3 rounded-[10px] px-3 text-[0.95rem] font-medium transition-colors',
              active ? 'bg-sun/15 text-paper' : 'text-mist hover:bg-white/5 hover:text-paper',
            )}
          >
            <Icon className={cn('size-[1.15rem]', active && 'text-sun')} aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Fixed tab bar on phones, like a native app. */
export function TabBar({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Admin sections"
      className="fixed inset-x-0 bottom-0 z-30 border-t hairline bg-night/92 pb-safe backdrop-blur-xl md:hidden"
    >
      <ul className="mx-auto flex max-w-md">
        {items.map((item) => {
          const Icon = ICONS[item.icon];
          const active = isActive(pathname, item.href);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold',
                  active ? 'text-sun' : 'text-mist',
                )}
              >
                <Icon className="size-5" aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
