'use client';

// The staff app's frame, after the ZELab panel: on tablets and computers a floating glass sidebar that starts as
// a rail of icons and opens to the full menu; on phones a small top bar with Back, a bottom tab bar and the full menu in a drawer.

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import {
  BookOpen,
  CalendarCheck,
  ChartColumn,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Contact,
  ExternalLink,
  Globe,
  Inbox,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessagesSquare,
  Quote,
  Route,
  Search,
  Settings,
  ShieldCheck,
  UserCog,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { staffLogout } from '@/app/admin/login/actions';
import { Logo } from '@/components/brand/Logo';
import { goBack, internalLink, useBackToClose, useTrail } from '@/components/nav/history';
import { cn } from '@/lib/cn';
import { activeItem, parentPath, phoneTabs, type NavGroup, type NavIcon, type NavItem } from '../nav';

const ICONS: Record<NavIcon, LucideIcon> = {
  overview: LayoutDashboard,
  requests: MessagesSquare,
  bookings: CalendarCheck,
  inquiries: Inbox,
  customers: Contact,
  website: Globe,
  trips: Route,
  destinations: MapPin,
  faqs: CircleHelp,
  guides: BookOpen,
  reviews: Quote,
  team: UsersRound,
  reports: ChartColumn,
  admin: ShieldCheck,
  staff: UserCog,
  settings: Settings,
};

type User = { name: string; role: string };

// ── Remembered choices (this device only) ──

const RAIL_KEY = 'goaway.admin.menu';
const listeners = new Set<() => void>();
function subscribeRail(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}
/** Folded to a rail of icons until the person opens it; their choice is then remembered. */
function readRail(): boolean {
  try {
    return localStorage.getItem(RAIL_KEY) !== 'open';
  } catch {
    return true;
  }
}
function writeRail(rail: boolean) {
  try {
    localStorage.setItem(RAIL_KEY, rail ? 'rail' : 'open');
  } catch {
    // Storage blocked: the choice lasts until reload.
  }
  listeners.forEach((fn) => fn());
}

// ── The list of pages, used by the panel and the phone drawer ──

function PageRow({ item, active, child, replace, onClick }: { item: NavItem; active: boolean; child?: boolean; replace?: boolean; onClick?: () => void }) {
  const Icon = ICONS[item.icon];
  return (
    <li>
      <Link
        href={item.href}
        replace={replace}
        onClick={onClick}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'relative flex items-center gap-3 rounded-[10px] px-3 text-[0.9rem] transition-colors',
          child ? 'min-h-10' : 'min-h-11',
          active ? 'nav-active font-semibold text-paper' : 'text-mist hover:bg-white/5 hover:text-paper',
        )}
      >
        <Icon aria-hidden className={cn('size-[1.1rem] shrink-0', active && 'text-sun')} />
        <span className="min-w-0 truncate">{item.label}</span>
      </Link>
    </li>
  );
}

function Pages({ groups, current, replace, onPick }: { groups: NavGroup[]; current?: NavItem; replace?: boolean; onPick?: () => void }) {
  const [query, setQuery] = useState('');
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const router = useRouter();
  const all = groups.flatMap((g) => g.items.map((item) => ({ item, group: g.label ?? '' })));
  const q = query.trim().toLowerCase();
  const results = q ? all.filter(({ item, group }) => `${item.label} ${group}`.toLowerCase().includes(q)) : null;
  const pick = () => {
    setQuery('');
    onPick?.();
  };

  return (
    <>
      <label className="mx-4 mb-1 flex shrink-0 items-center gap-2.5 border-b border-white/15 px-1 py-2.5 text-mist">
        <Search aria-hidden className="size-4 shrink-0" />
        <input
          data-page-search
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && results?.[0]) {
              e.preventDefault();
              const { href } = results[0].item;
              pick();
              if (replace) router.replace(href);
              else router.push(href);
            }
            if (e.key === 'Escape' && query) {
              e.stopPropagation();
              setQuery('');
            }
          }}
          placeholder="Search pages"
          aria-label="Search pages"
          className="min-w-0 flex-1 bg-transparent text-[16px] text-paper outline-none placeholder:text-mist/60 md:text-sm"
        />
        <kbd aria-hidden className="hidden rounded px-1 text-[10px] font-semibold text-mist/70 lg:block">⌘K</kbd>
      </label>

      <nav aria-label="Admin sections" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2 [scrollbar-width:thin]">
        {results ? (
          results.length ? (
            <ul className="mt-2 space-y-0.5">
              {results.map(({ item }) => <PageRow key={item.href} item={item} active={item === current} replace={replace} onClick={pick} />)}
            </ul>
          ) : (
            <p className="px-4 py-6 text-center text-sm text-mist">No page matches that.</p>
          )
        ) : (
          groups.map((group, g) => {
            if (!group.label) {
              return (
                <div key={group.key}>
                  <p className="nav-section">Main</p>
                  <ul className="space-y-0.5">
                    {group.items.map((item) => <PageRow key={item.href} item={item} active={item === current} replace={replace} onClick={pick} />)}
                  </ul>
                </div>
              );
            }
            const here = group.items.some((item) => item === current);
            // The group in use is open; requests are what staff come for, so they start open too.
            const open = opened[group.key] ?? (here || group.key === 'requests');
            const GroupIcon = ICONS[group.icon!];
            return (
              <div key={group.key} className="mt-0.5">
                {g === 1 && <p className="nav-section">Workspace</p>}
                <button
                  type="button"
                  onClick={() => setOpened((o) => ({ ...o, [group.key]: !open }))}
                  aria-expanded={open}
                  className={cn('flex min-h-11 w-full items-center gap-3 rounded-[10px] px-3 text-left text-[0.9rem] hover:bg-white/5', here ? 'font-semibold text-paper' : 'text-sand')}
                >
                  <GroupIcon aria-hidden className={cn('size-[1.1rem] shrink-0', here ? 'text-sun' : 'text-mist')} />
                  <span className="min-w-0 flex-1 truncate">{group.label}</span>
                  <ChevronDown aria-hidden className={cn('size-4 shrink-0 text-mist transition-transform', open && 'rotate-180')} />
                </button>
                {open && (
                  <ul className="nav-tree">
                    {group.items.map((item) => <PageRow key={item.href} item={item} active={item === current} child replace={replace} onClick={pick} />)}
                  </ul>
                )}
              </div>
            );
          })
        )}
      </nav>
    </>
  );
}

function Account({ user, rail, onOpen }: { user: User; rail?: boolean; onOpen?: () => void }) {
  const [more, setMore] = useState(false);
  return (
    <div className={cn('mx-3 shrink-0 border-t border-white/10 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2', rail && 'flex flex-col items-center gap-1')}>
      {rail ? (
        <button type="button" onClick={onOpen} title={user.name} className="grid size-11 place-items-center rounded-full text-sm font-bold text-sun hover:bg-white/5">
          {user.name.slice(0, 1).toUpperCase()}
          <span className="sr-only">{user.name}: open the menu</span>
        </button>
      ) : (
        <>
          <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="flex min-h-11 w-full items-center gap-2 rounded-[10px] px-2 text-left text-sm font-semibold text-paper hover:bg-white/5">
            <span className="min-w-0 flex-1 truncate">{user.name}</span>
            <ChevronRight aria-hidden className={cn('size-4 shrink-0 text-mist transition-transform', more && 'rotate-90')} />
          </button>
          {more && (
            <div className="px-2 pb-1">
              <p className="truncate text-xs text-mist">{user.role}</p>
              <Link href="/" className="flex min-h-10 items-center gap-3 text-sm text-mist hover:text-paper">
                <ExternalLink aria-hidden className="size-4" /> View the website
              </Link>
            </div>
          )}
        </>
      )}
      <form action={staffLogout} className={cn(!rail && 'w-full')}>
        <button title="Sign out" className={cn('flex items-center gap-3 text-sm font-medium text-danger-soft hover:bg-white/5', rail ? 'size-11 justify-center rounded-full' : 'min-h-11 w-full rounded-[10px] px-2')}>
          <LogOut aria-hidden className="size-[1.1rem]" />
          <span className={cn(rail && 'sr-only')}>Sign out</span>
        </button>
      </form>
    </div>
  );
}

export function AdminShell({ groups, user, children }: { groups: NavGroup[]; user: User; children: ReactNode }) {
  useTrail();
  const pathname = usePathname();
  const router = useRouter();
  const items = groups.flatMap((g) => g.items);
  const current = activeItem(items, pathname);
  const tabs = phoneTabs(items);
  const rail = useSyncExternalStore(subscribeRail, readRail, () => true);
  const panel = useRef<HTMLElement>(null);

  // The drawer remembers the page it was opened on, so changing page closes it.
  const [drawerAt, setDrawerAt] = useState<string | null>(null);
  const drawer = drawerAt === pathname;
  const closeDrawer = () => setDrawerAt(null);
  const layer = useBackToClose(drawer, closeDrawer);

  useEffect(() => {
    if (!drawer) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawerAt(null);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [drawer]);

  const openSearch = useCallback(() => {
    writeRail(false);
    requestAnimationFrame(() => panel.current?.querySelector<HTMLInputElement>('[data-page-search]')?.focus());
  }, []);

  // ⌘K or Ctrl+K reaches the page search from anywhere.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k') return;
      e.preventDefault();
      openSearch();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openSearch]);

  const home = pathname === '/admin';

  return (
    <div className={cn('admin-app min-h-dvh', rail ? 'md:pl-[6.25rem]' : 'md:pl-[16.75rem]')}>
      <div aria-hidden className="admin-bg fixed inset-0 -z-10 print:hidden" />

      {/* ── Tablets and computers ── */}
      <aside ref={panel} aria-label="Navigation" className={cn('fixed bottom-3 left-3 top-3 z-30 hidden md:block print:!hidden', rail ? 'w-[4.75rem]' : 'w-[15.25rem]')}>
        <div className="nav-panel flex h-full min-h-0 flex-col">
          {rail ? (
            <div className="mx-3 flex shrink-0 justify-center border-b border-white/10 pb-1 pt-3">
              <button type="button" onClick={openSearch} title="Search pages" className="grid size-11 place-items-center rounded-full text-mist hover:bg-white/5 hover:text-paper">
                <Search aria-hidden className="size-[1.15rem]" />
                <span className="sr-only">Search pages</span>
              </button>
            </div>
          ) : (
            <span aria-hidden className="h-3 shrink-0" />
          )}
          {rail ? (
            <nav aria-label="Admin sections" className="flex min-h-0 flex-1 flex-col items-center gap-1 overflow-y-auto py-2 [scrollbar-width:none]">
              {groups.map((group, g) => (
                <div key={group.key} className="flex w-full flex-col items-center gap-1">
                  {g > 0 && <span aria-hidden className="my-1 h-px w-7 bg-white/12" />}
                  {/* The rail stays short enough to show every area: the website's lists sit behind one icon. */}
                  {(group.key === 'website' ? group.items.slice(0, 1) : group.items).map((item) => {
                    const Icon = ICONS[item.icon];
                    const active = item === current || (group.key === 'website' && group.items.some((i) => i === current));
                    const label = group.key === 'website' ? 'Website' : item.label;
                    return (
                      <Link key={item.href} href={item.href} title={label} aria-current={active ? 'page' : undefined} className={cn('relative grid size-11 shrink-0 place-items-center rounded-full', active ? 'nav-active text-sun' : 'text-mist hover:bg-white/5 hover:text-paper')}>
                        <Icon aria-hidden className="size-[1.15rem]" />
                        <span className="sr-only">{label}</span>
                      </Link>
                    );
                  })}
                </div>
              ))}
            </nav>
          ) : (
            <Pages groups={groups} current={current} />
          )}
          <Account user={user} rail={rail} onOpen={() => writeRail(false)} />
        </div>
        <button
          type="button"
          onClick={() => writeRail(!rail)}
          aria-expanded={!rail}
          title={rail ? 'Open the menu' : 'Fold the menu'}
          className="absolute -right-3.5 top-5 grid size-8 place-items-center rounded-full border border-white/15 bg-deep text-paper shadow-lg hover:bg-forest"
        >
          {rail ? <ChevronRight aria-hidden className="size-4" /> : <ChevronLeft aria-hidden className="size-4" />}
          <span className="sr-only">{rail ? 'Open the menu' : 'Fold the menu'}</span>
        </button>
      </aside>

      {/* ── Phones: top bar ── */}
      <header className="sticky top-0 z-30 bg-linear-to-b from-night from-60% to-transparent px-3 pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] md:hidden print:hidden">
        <div className="nav-bar flex h-13 items-center gap-1 px-1.5">
          {home ? (
            <span className="grid size-11 place-items-center">
              <Logo className="h-8 w-auto" priority />
            </span>
          ) : (
            <button type="button" onClick={() => goBack(router, parentPath(pathname))} className="grid size-11 place-items-center rounded-full text-paper hover:bg-white/10">
              <ChevronLeft aria-hidden className="size-6" />
              <span className="sr-only">Back</span>
            </button>
          )}
          <p className="min-w-0 flex-1 truncate text-center text-[0.95rem] font-semibold text-paper">{current?.label ?? 'Go Away'}</p>
          <button type="button" onClick={() => setDrawerAt(pathname)} aria-haspopup="dialog" aria-expanded={drawer} className="grid size-11 place-items-center rounded-full text-paper hover:bg-white/10">
            <Menu aria-hidden className="size-5" />
            <span className="sr-only">Menu</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1800px] px-3 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-1 sm:px-5 md:pb-10 md:pl-2 md:pr-6 md:pt-6 print:p-0">{children}</main>

      {/* ── Phones: bottom tabs ── */}
      <nav aria-label="Main pages" className="fixed inset-x-0 bottom-0 z-30 border-t border-white/12 bg-night pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] md:hidden print:hidden">
        <ul className="mx-auto flex max-w-lg">
          {tabs.map((item) => {
            const Icon = ICONS[item.icon];
            const active = current === item || (item.href === '/admin/content' && pathname.startsWith('/admin/content'));
            return (
              <li key={item.href} className="min-w-0 flex-1">
                <Link href={item.href} aria-current={active ? 'page' : undefined} className={cn('relative flex h-16 flex-col items-center justify-center gap-1 text-[0.72rem] font-semibold', active ? 'text-sun' : 'text-mist')}>
                  {active && <span aria-hidden className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-sun" />}
                  <Icon aria-hidden className="size-5" />
                  <span className="max-w-full truncate px-1">{item.href === '/admin/content' ? 'Website' : item.label}</span>
                </Link>
              </li>
            );
          })}
          <li className="min-w-0 flex-1">
            <button type="button" onClick={() => setDrawerAt(pathname)} aria-haspopup="dialog" aria-expanded={drawer} className="flex h-16 w-full flex-col items-center justify-center gap-1 text-[0.72rem] font-semibold text-mist">
              <Menu aria-hidden className="size-5" />
              Menu
            </button>
          </li>
        </ul>
      </nav>

      {drawer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-50 md:hidden"
          // A page picked here takes the menu's place in history, so Back returns to where the menu was opened.
          onClickCapture={(e) => {
            if (e.target instanceof Element && e.target.closest('button[title="Sign out"]')) layer.leave();
            const href = internalLink(e);
            if (!href) return;
            e.preventDefault();
            layer.leave();
            closeDrawer();
            router.replace(href);
          }}
        >
          <button type="button" aria-label="Close the menu" tabIndex={-1} className="absolute inset-0 bg-night/80" onClick={closeDrawer} />
          <div className="nav-panel drawer-in absolute bottom-[calc(0.75rem+env(safe-area-inset-bottom))] right-3 top-[calc(0.75rem+env(safe-area-inset-top))] flex w-[17rem] max-w-[82vw] flex-col !bg-deep">
            <div className="flex items-center justify-between px-4 pb-1 pt-3">
              <Logo className="h-10 w-auto" />
              <button type="button" onClick={closeDrawer} className="grid size-10 place-items-center rounded-full text-paper hover:bg-white/10">
                <X aria-hidden className="size-5" />
                <span className="sr-only">Close</span>
              </button>
            </div>
            <Pages groups={groups} current={current} replace onPick={closeDrawer} />
            <Account user={user} />
          </div>
        </div>
      )}
    </div>
  );
}
