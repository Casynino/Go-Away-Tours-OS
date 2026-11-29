'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { ArrowRight, ChevronDown, ChevronLeft, Mail, Menu, MessageCircle, Phone, X, type LucideIcon } from 'lucide-react';
import NextLink from 'next/link';
import { useRouter } from 'next/navigation';
import { goBack, internalLink, useBackToClose, useTrail } from '@/components/nav/history';
import { Link, usePathname, useRouter as useSiteRouter } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { Logo } from '@/components/brand/Logo';
import { Photo } from '@/components/media/Photo';
import { cn } from '@/lib/cn';
import { LocaleSwitcher } from './LocaleSwitcher';
import { isActivePath } from './nav';
import { NudgeArrow } from '@/components/site/NudgeArrow';

export type MenuRow = { href: string; label: string; hint: string; image: string };
export type MenuGroup = { title: string; items: MenuRow[]; columns?: 1 | 2 | 3 };
export type MenuPanel = {
  id: string;
  label: string;
  /** Paths that light the trigger up as "you are here". */
  match: string[];
  groups: MenuGroup[];
  feature: { href: string; kicker: string; title: string; action: string; image: string };
};
type ContactAction = { kind: 'phone' | 'whatsapp' | 'email'; href: string; label: string };

type Props = {
  labels: { home: string; primary: string; menu: string; open: string; close: string; contact: string; language: string; login: string; myTrips: string; back: string };
  panels: MenuPanel[];
  links: { href: string; label: string }[];
  /** The groups of the full-screen menu. */
  sheet: MenuGroup[];
  plan: { href: string; label: string };
  quote: { href: string; label: string };
  /** Only the contact details saved in Settings. */
  contact: ContactAction[];
  enabledLocales: readonly AppLocale[];
};

const CONTACT_ICON: Record<ContactAction['kind'], LucideIcon> = { phone: Phone, whatsapp: MessageCircle, email: Mail };


function subscribeToScroll(onChange: () => void) {
  window.addEventListener('scroll', onChange, { passive: true });
  return () => window.removeEventListener('scroll', onChange);
}
const isScrolled = () => window.scrollY > 12;
const notScrolled = () => false;

const BAR_LINK =
  'relative inline-flex h-11 items-center gap-1 whitespace-nowrap rounded-full px-3 text-[0.94rem] font-medium text-paper/85 transition-colors hover:text-paper 2xl:px-3.5 ' +
  // A short sun-coloured line under the page you are on.
  'after:absolute after:inset-x-3 after:bottom-1.5 after:h-px after:origin-left after:scale-x-0 after:bg-sun after:transition-transform after:duration-300 2xl:after:inset-x-3.5';
const BAR_LINK_ON = 'text-paper after:scale-x-100';

/** One menu entry: a small photograph with the page name on it. `compact` is the phone menu's two-column size. */
function Row({ item, current, compact, onClick }: { item: MenuRow; current: boolean; compact?: boolean; onClick?: () => void }) {
  return (
    <Link href={item.href} aria-current={current ? 'page' : undefined} title={compact ? undefined : item.hint || undefined} onClick={onClick} className="group/row block rounded-[10px]">
      <span className={cn('relative isolate block overflow-hidden rounded-[10px] ring-1', current ? 'ring-sun/70' : 'ring-white/10', compact ? 'h-[4.5rem]' : 'h-16')}>
        <Photo
          src={item.image}
          alt=""
          fill
          sizes="(min-width: 1280px) 9rem, 46vw"
          quality={60}
          className="-z-20 object-cover transition-transform duration-500 group-hover/row:scale-[1.07]"
        />
        <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-night/90 via-night/30 to-transparent" />
        <span className={cn('absolute inset-x-2 bottom-1.5 font-semibold leading-tight', compact ? 'text-[0.9rem]' : 'text-[0.78rem]', current ? 'text-sun' : 'text-paper')}>{item.label}</span>
      </span>
    </Link>
  );
}

/** Header bar, the two wide desktop panels and the full-screen menu for phones and tablets. */
export function SiteMenu({ labels, panels, links, sheet, plan, quote, contact, enabledLocales }: Props) {
  const pathname = usePathname();
  const scrolled = useSyncExternalStore(subscribeToScroll, isScrolled, notScrolled);
  const baseId = useId();

  // Both menus remember the page they were opened on, so a change of page closes them without an effect.
  const [sheetAt, setSheetAt] = useState<string | null>(null);
  const sheetOpen = sheetAt === pathname;
  // `pinned`: opened by a click or the keyboard, so it stays until closed; a hover-opened panel follows the mouse.
  const [wide, setWide] = useState<{ id: string; at: string; pinned: boolean } | null>(null);
  const openPanel = wide && wide.at === pathname ? panels.find((panel) => panel.id === wide.id) ?? null : null;
  const pinned = Boolean(openPanel && wide?.pinned);

  const header = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  useTrail();
  const router = useRouter();
  const siteRouter = useSiteRouter();
  const layer = useBackToClose(sheetOpen, () => setSheetAt(null));
  const parent = pathname.split('/').slice(0, -1).join('/') || '/';
  const closeButton = useRef<HTMLButtonElement>(null);
  const panelBox = useRef<HTMLDivElement>(null);

  const closePanel = useCallback(() => setWide(null), []);
  const closeSheet = useCallback(() => {
    setSheetAt(null);
    burger.current?.focus();
  }, []);

  // Full-screen menu: the page behind does not scroll, focus starts on the close button, and the menu
  // lets go if the screen grows into the desktop layout (rotation, split view).
  useEffect(() => {
    if (!sheetOpen) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    const desktop = window.matchMedia('(min-width: 1280px)');
    const onDesktop = () => desktop.matches && setSheetAt(null);
    desktop.addEventListener('change', onDesktop);
    return () => {
      document.body.style.overflow = overflow;
      desktop.removeEventListener('change', onDesktop);
    };
  }, [sheetOpen]);

  // Wide panel: Escape closes it and hands focus back to its trigger.
  const openId = openPanel?.id ?? null;
  useEffect(() => {
    if (!openId) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setWide(null);
      header.current?.querySelector<HTMLElement>(`[data-panel-trigger="${openId}"]`)?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [openId]);

  const hoverPanel = (id: string) => (e: PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType !== 'mouse') return;
    setWide((now) => (now && now.id === id && now.at === pathname ? now : { id, at: pathname, pinned: false }));
  };
  // A click never shuts a panel that hovering has only just opened: it pins it instead.
  const pressPanel = (id: string) => () =>
    setWide((now) => (now && now.id === id && now.at === pathname && now.pinned ? null : { id, at: pathname, pinned: true }));
  const onTriggerKey = (id: string) => (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'ArrowDown') return;
    e.preventDefault();
    setWide({ id, at: pathname, pinned: true });
    requestAnimationFrame(() => panelBox.current?.querySelector('a')?.focus());
  };
  const leaveWithMouse = () => {
    if (!pinned) closePanel();
  };
  // Tabbing out of the header closes the panel.
  const onHeaderBlur = (e: FocusEvent<HTMLElement>) => {
    if (openPanel && e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) closePanel();
  };

  // Escape closes the full-screen menu; Tab stays inside it.
  const onDialogKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      closeSheet();
      return;
    }
    if (e.key !== 'Tab' || !dialog.current) return;
    const items = dialog.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };
  // Any link in the menu closes it (a link to the page you are already on would otherwise leave it open).
  // A page picked in the menu takes the menu's place in history, so Back returns to where it was opened.
  const onDialogLink = (e: MouseEvent<HTMLDivElement>) => {
    const href = internalLink(e);
    if (!href) return;
    e.preventDefault();
    layer.leave();
    setSheetAt(null);
    router.replace(href);
  };

  const onDialogClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target instanceof Element && e.target.closest('a')) setSheetAt(null);
  };

  const solid = scrolled || Boolean(openPanel);
  const panelId = `${baseId}-panel`;

  return (
    <>
      <header
        ref={header}
        data-solid={solid}
        onMouseLeave={leaveWithMouse}
        onBlur={onHeaderBlur}
        className={cn(
          'group/header fixed inset-x-0 top-0 z-40 border-b pt-safe text-paper transition-[background-color,border-color] duration-300',
          openPanel ? 'border-paper/10 bg-night' : scrolled ? 'border-paper/10 bg-deep/90 backdrop-blur-md' : 'border-transparent',
        )}
      >
        {/* A soft shade so the logo and links stay readable over a bright photo or the morning sky. */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[170%] bg-linear-to-b from-night/60 via-night/25 to-transparent transition-opacity duration-300 group-data-[solid=true]/header:opacity-0"
        />

        <div className="gutter-x">
          <div className="column flex h-14 items-center gap-2 md:h-16 md:gap-3">
            {/* Phones and tablets: a Back that always works, even on a page opened from a shared link. */}
            {pathname !== '/' && (
              <button type="button" aria-label={labels.back} onClick={() => goBack(siteRouter, parent)} className="-ml-2.5 -mr-1 grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-paper/10 xl:hidden">
                <ChevronLeft aria-hidden className="size-6" strokeWidth={1.9} />
              </button>
            )}
            <Link href="/" aria-label={labels.home} onMouseEnter={leaveWithMouse} className="-ml-1 shrink-0 rounded-[8px] p-1">
              <Logo className="h-10 w-auto md:h-11 lg:h-12" priority />
            </Link>

            <nav aria-label={labels.primary} className="ml-6 hidden min-w-0 flex-1 xl:block 2xl:ml-10">
              <ul className="flex items-center">
                {panels.map((panel) => {
                  const here = panel.match.some((href) => isActivePath(pathname, href));
                  const open = openPanel?.id === panel.id;
                  return (
                    <li key={panel.id}>
                      <button
                        type="button"
                        data-panel-trigger={panel.id}
                        aria-expanded={open}
                        aria-controls={open ? panelId : undefined}
                        onPointerEnter={hoverPanel(panel.id)}
                        onClick={pressPanel(panel.id)}
                        onKeyDown={onTriggerKey(panel.id)}
                        className={cn(BAR_LINK, (here || open) && BAR_LINK_ON)}
                      >
                        {panel.label}
                        <ChevronDown aria-hidden className={cn('size-4 opacity-60 transition-transform duration-200', open && 'rotate-180')} />
                      </button>
                    </li>
                  );
                })}
                {links.map((link) => {
                  const here = isActivePath(pathname, link.href);
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={here ? 'page' : undefined}
                        onMouseEnter={leaveWithMouse}
                        className={cn(BAR_LINK, here && BAR_LINK_ON)}
                      >
                        {link.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="ml-auto flex shrink-0 items-center gap-1 md:gap-2" onMouseEnter={leaveWithMouse}>
              <LocaleSwitcher enabled={enabledLocales} />
              {/* The office sign-in. It lives outside the language routes, so it is a plain Next link. */}
              <NextLink
                href="/admin/login"
                prefetch={false}
                className="hidden h-11 items-center whitespace-nowrap px-3 text-[0.94rem] font-medium text-paper/85 transition-colors hover:text-paper sm:inline-flex"
              >
                {labels.login}
              </NextLink>
              <Link
                href={plan.href}
                className="cta max-sm:!hidden"
              >
                {plan.label}
                <NudgeArrow />
              </Link>
              <button
                ref={burger}
                type="button"
                aria-haspopup="dialog"
                aria-expanded={sheetOpen}
                aria-label={labels.open}
                onClick={() => setSheetAt(pathname)}
                className="-mr-2 grid size-11 place-items-center rounded-full transition-colors hover:bg-paper/10 xl:hidden"
              >
                <Menu aria-hidden className="size-5" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </div>

        {openPanel && (
          <>
            {/* The rest of the page dims; pressing it (or moving onto it, for a hover-opened panel) closes the panel. */}
            <div aria-hidden onClick={closePanel} onMouseEnter={leaveWithMouse} className="absolute inset-x-0 top-full hidden h-dvh bg-night/45 xl:block" />
            <div
              ref={panelBox}
              id={panelId}
              className="absolute inset-x-0 top-full hidden max-h-[calc(100dvh-4.25rem)] overflow-y-auto border-t border-paper/10 bg-night/95 shadow-[0_30px_60px_-24px_rgb(0_0_0/0.7)] backdrop-blur-xl xl:block"
            >
              <div key={openPanel.id} className="gutter-x rise-in">
                <div className="column py-3.5">
                  {/* Groups sit side by side when the screen is wide enough, otherwise one under the other. */}
                  <div className="flex flex-wrap gap-x-10 gap-y-3">
                    {openPanel.groups.map((group) => (
                      <div key={group.title}>
                        <p className="pb-1.5 text-[0.72rem] font-medium text-mist/60">{group.title}</p>
                        <ul className="flex flex-wrap gap-2">
                          {group.items.map((item) => (
                            <li key={item.href} className="w-[8.75rem]">
                              <Row item={item} current={isActivePath(pathname, item.href)} onClick={closePanel} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                  <Link href={openPanel.feature.href} onClick={closePanel} className="group/feature mt-3 flex items-center justify-between gap-4 border-t border-paper/10 pt-2.5 text-[0.82rem] text-mist hover:text-paper">
                    <span>
                      <span className="text-sun">{openPanel.feature.kicker}</span> · {openPanel.feature.title}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-paper">
                      {openPanel.feature.action}
                      <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/feature:translate-x-1" />
                    </span>
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}
      </header>

      {sheetOpen && (
        // The page dims behind a small panel that drops from the top; pressing the dimmed page closes it.
        <div
          ref={dialog}
          role="dialog"
          aria-modal="true"
          aria-label={labels.menu}
          onKeyDown={onDialogKey}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeSheet();
            else onDialogClick(e);
          }}
          onClickCapture={onDialogLink}
          className="site-menu fixed inset-0 z-[80] overflow-y-auto overscroll-contain bg-night/60 backdrop-blur-sm xl:hidden"
        >
          <div className="rise-in rounded-b-[16px] border-b border-paper/10 bg-night text-paper shadow-[0_30px_60px_-30px_rgb(0_0_0/0.9)]">
            <div className="pt-safe">
              <div className="column flex h-14 items-center justify-between md:h-16">
                <Link href="/" aria-label={labels.home} className="-ml-1 rounded-[8px] p-1">
                  <Logo className="h-10 w-auto md:h-11" />
                </Link>
                <button
                  ref={closeButton}
                  type="button"
                  aria-label={labels.close}
                  onClick={closeSheet}
                  className="-mr-2 grid size-11 place-items-center rounded-full transition-colors hover:bg-paper/10"
                >
                  <X aria-hidden className="size-5" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            <div className="column grid gap-x-5 gap-y-4 pb-5 pt-1 md:grid-cols-3">
              {sheet.map((group) => (
                <section key={group.title}>
                  <h2 className="font-sans text-[0.75rem] font-medium text-mist/60">{group.title}</h2>
                  <ul className="mt-1.5 grid grid-cols-2 gap-2">
                    {group.items.map((item) => (
                      <li key={item.href}>
                        <Row item={item} current={isActivePath(pathname, item.href)} compact />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>

            <div className="column flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-paper/10 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pt-3.5">
              <Link href={plan.href} className="cta">
                {plan.label}
                <NudgeArrow />
              </Link>
              <Link href={quote.href} className="inline-flex min-h-10 items-center text-[0.9rem] font-medium text-paper underline decoration-paper/30 underline-offset-4 hover:decoration-sun">
                {quote.label}
              </Link>
              {contact.map(({ kind, href, label }) => {
                const Icon = CONTACT_ICON[kind];
                return (
                  <a
                    key={kind}
                    href={href}
                    {...(kind === 'whatsapp' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className="inline-flex min-h-10 items-center gap-1.5 text-[0.875rem] text-mist hover:text-paper"
                  >
                    <Icon aria-hidden className="size-4 text-sun" strokeWidth={1.75} />
                    {label}
                  </a>
                );
              })}
              <Link href="/account" prefetch={false} className="inline-flex min-h-10 items-center text-[0.9rem] font-medium text-paper underline decoration-paper/30 underline-offset-4 hover:decoration-sun">
                {labels.myTrips}
              </Link>
              <NextLink href="/admin/login" prefetch={false} className="inline-flex min-h-10 items-center text-[0.9rem] font-medium text-paper underline decoration-paper/30 underline-offset-4 hover:decoration-sun">
                {labels.login}
              </NextLink>
              <LocaleSwitcher enabled={enabledLocales} variant="list" className="w-full" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
