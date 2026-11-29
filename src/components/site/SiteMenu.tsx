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
import { ArrowRight, ChevronDown, ChevronRight, Mail, Menu, MessageCircle, Phone, X, type LucideIcon } from 'lucide-react';
import { Link, usePathname } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { Logo } from '@/components/brand/Logo';
import { Photo } from '@/components/media/Photo';
import { cn } from '@/lib/cn';
import { LocaleSwitcher } from './LocaleSwitcher';
import { isActivePath } from './nav';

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
  labels: { home: string; primary: string; menu: string; open: string; close: string; contact: string; language: string };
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

const COLS = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' } as const;
const SPAN = { 1: 'col-span-1', 2: 'col-span-2', 3: 'col-span-3' } as const;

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

/** One menu row: a big target with a small photograph, the page name, one line about it and a chevron. */
function Row({ item, current, compact, onClick }: { item: MenuRow; current: boolean; compact?: boolean; onClick?: () => void }) {
  return (
    <Link
      href={item.href}
      aria-current={current ? 'page' : undefined}
      onClick={onClick}
      className={cn(
        'group/row flex items-center gap-3.5 rounded-[14px] transition-colors hover:bg-paper/[0.07] focus-visible:bg-paper/[0.07]',
        compact ? 'min-h-[3.75rem] px-2 py-2' : 'min-h-16 px-2.5 py-2.5',
      )}
    >
      <span className="relative size-12 shrink-0 overflow-hidden rounded-[11px] ring-1 ring-paper/10">
        <Photo src={item.image} alt="" fill sizes="56px" quality={60} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={cn('block text-[0.97rem] font-semibold leading-snug', current ? 'text-sun' : 'text-paper')}>{item.label}</span>
        {item.hint && <span className="mt-0.5 block text-[0.86rem] leading-snug text-mist/75">{item.hint}</span>}
      </span>
      <ChevronRight
        aria-hidden
        className="size-4 shrink-0 text-paper/35 transition-[transform,color] duration-200 group-hover/row:translate-x-0.5 group-hover/row:text-sun"
      />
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
          <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 md:h-16 md:gap-3 md:px-6 lg:h-[4.25rem] lg:px-10">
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
              <Link
                href={plan.href}
                className="hidden h-10 items-center rounded-full bg-sun px-5 text-[0.92rem] font-semibold text-night transition-colors hover:bg-sun-hover active:bg-sun-active sm:inline-flex"
              >
                {plan.label}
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
                <Menu aria-hidden className="size-6" strokeWidth={1.75} />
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
              className="absolute inset-x-0 top-full hidden max-h-[calc(100dvh-4.25rem)] overflow-y-auto border-t border-paper/10 bg-night shadow-[0_30px_60px_-24px_rgb(0_0_0/0.7)] xl:block"
            >
              <div key={openPanel.id} className="gutter-x rise-in">
                <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_22rem] gap-10 px-10 py-7">
                  <div className="grid grid-cols-3 content-start gap-x-6">
                    {openPanel.groups.map((group) => (
                      <div key={group.title} className={SPAN[group.columns ?? 3]}>
                        <p className="px-2.5 pb-2 text-[0.8rem] font-medium text-mist/70">{group.title}</p>
                        <ul className={cn('-mx-0.5 grid gap-x-3 gap-y-0.5', COLS[group.columns ?? 3])}>
                          {group.items.map((item) => (
                            <li key={item.href}>
                              <Row item={item} current={isActivePath(pathname, item.href)} onClick={closePanel} />
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  <Link
                    href={openPanel.feature.href}
                    onClick={closePanel}
                    className="group/feature relative isolate flex min-h-60 flex-col justify-end overflow-hidden rounded-[20px] bg-deep p-5"
                  >
                    <Photo
                      src={openPanel.feature.image}
                      alt=""
                      fill
                      sizes="352px"
                      quality={60}
                      className="-z-20 transition-transform duration-700 ease-out-soft group-hover/feature:scale-[1.04]"
                    />
                    <span aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-night/90 via-night/35 to-transparent" />
                    <span className="text-sm font-medium text-sun">{openPanel.feature.kicker}</span>
                    <span className="mt-1 font-display text-[1.6rem] leading-[1.1] text-paper">{openPanel.feature.title}</span>
                    <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-paper">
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
        <div
          ref={dialog}
          role="dialog"
          aria-modal="true"
          aria-label={labels.menu}
          onKeyDown={onDialogKey}
          onClick={onDialogClick}
          className="site-menu fixed inset-0 z-[80] flex flex-col overflow-y-auto overscroll-contain bg-night text-paper xl:hidden"
        >
          <div className="sticky top-0 z-10 border-b border-paper/10 bg-night pt-safe">
            <div className="gutter-x">
              <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 md:h-16 md:px-6 lg:h-[4.25rem] lg:px-10">
                <Link href="/" aria-label={labels.home} className="-ml-1 rounded-[8px] p-1">
                  <Logo className="h-10 w-auto md:h-11 lg:h-12" />
                </Link>
                <button
                  ref={closeButton}
                  type="button"
                  aria-label={labels.close}
                  onClick={closeSheet}
                  className="-mr-2 grid size-11 place-items-center rounded-full transition-colors hover:bg-paper/10"
                >
                  <X aria-hidden className="size-6" strokeWidth={1.75} />
                </button>
              </div>
            </div>
          </div>

          <div className="gutter-x grow">
            <div className="mx-auto grid max-w-3xl gap-7 px-4 pb-8 pt-5 md:px-6 md:pt-7">
              {sheet.map((group, i) => (
                <section key={group.title} className="rise-in" style={{ animationDelay: `${60 + i * 60}ms` }}>
                  <h2 className="px-0.5 font-sans text-[0.8rem] font-semibold tracking-[0.02em] text-mist/70">{group.title}</h2>
                  <ul className="-mx-2 mt-1.5 grid sm:grid-cols-2 sm:gap-x-4">
                    {group.items.map((item) => (
                      <li key={item.href}>
                        <Row item={item} current={isActivePath(pathname, item.href)} compact />
                      </li>
                    ))}
                  </ul>
                </section>
              ))}

              {contact.length > 0 && (
                <section className="rise-in border-t border-paper/10 pt-6" style={{ animationDelay: '260ms' }}>
                  <h2 className="px-0.5 font-sans text-[0.8rem] font-semibold tracking-[0.02em] text-mist/70">{labels.contact}</h2>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {contact.map(({ kind, href, label }) => {
                      const Icon = CONTACT_ICON[kind];
                      return (
                        <li key={kind}>
                          <a
                            href={href}
                            {...(kind === 'whatsapp' ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-paper/15 px-4 text-[0.94rem] font-medium text-paper transition-colors hover:border-paper/40 hover:bg-paper/5"
                          >
                            <Icon aria-hidden className="size-4 text-sun" strokeWidth={1.75} />
                            {label}
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}

              <section className="rise-in border-t border-paper/10 pt-5" style={{ animationDelay: '300ms' }}>
                <h2 className="px-0.5 font-sans text-[0.8rem] font-semibold tracking-[0.02em] text-mist/70">{labels.language}</h2>
                <LocaleSwitcher enabled={enabledLocales} variant="list" className="mt-1" />
              </section>
            </div>
          </div>

          {/* The one primary action stays in reach while the list scrolls. */}
          <div className="sticky bottom-0 z-10 border-t border-paper/10 bg-night">
            <div className="gutter-x">
              <div className="mx-auto grid max-w-3xl gap-2.5 px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] pt-3 sm:grid-cols-2 md:px-6">
                <Link
                  href={plan.href}
                  className="inline-flex h-12 items-center justify-center rounded-full bg-sun px-5 text-[0.97rem] font-semibold text-night transition-colors hover:bg-sun-hover active:bg-sun-active"
                >
                  {plan.label}
                </Link>
                <Link
                  href={quote.href}
                  className="hidden h-12 items-center justify-center rounded-full border border-paper/25 px-5 text-[0.97rem] font-semibold text-paper transition-colors hover:border-paper/50 hover:bg-paper/5 sm:inline-flex"
                >
                  {quote.label}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
