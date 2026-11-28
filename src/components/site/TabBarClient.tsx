'use client';

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { Binoculars, House, Mail, Map as MapIcon, Menu, MessageCircle, Phone, Route, X, type LucideIcon } from 'lucide-react';
import { Link, usePathname } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { Logo } from '@/components/brand/Logo';
import { buttonClass } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { LocaleSwitcher } from './LocaleSwitcher';
import { isActivePath, ROUTES, type NavKey } from './nav';

type Props = {
  enabledLocales: readonly AppLocale[];
  /** Ready-made hrefs; null when that detail is not set in Settings. */
  contact: { phone: string | null; whatsapp: string | null; email: string | null };
  photo: { src: string; alt: string };
};

const TABS: { key: NavKey; label: 'home' | 'safaris' | 'destinations' | 'planShort'; icon: LucideIcon }[] = [
  { key: 'home', label: 'home', icon: House },
  { key: 'safaris', label: 'safaris', icon: Binoculars },
  { key: 'destinations', label: 'destinations', icon: MapIcon },
  { key: 'plan', label: 'planShort', icon: Route },
];

const SHEET_MAIN: NavKey[] = ['safaris', 'kilimanjaro', 'zanzibar', 'dayTrips', 'destinations', 'tours'];
const SHEET_REST: NavKey[] = ['travelGuide', 'faq', 'reviews', 'about', 'team', 'contact'];

const TAB =
  'relative flex h-full w-full flex-col items-center justify-center gap-1 text-[0.69rem] font-medium leading-none text-mist/85 transition-colors';
const TAB_ACTIVE = 'text-sun before:absolute before:top-0 before:h-0.5 before:w-8 before:rounded-full before:bg-sun';

export function TabBarClient({ enabledLocales, contact, photo }: Props) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    menuButton.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    closeButton.current?.focus();
    // The sheet only exists on phones: let go if the screen grows (rotation, split view).
    const wide = window.matchMedia('(min-width: 768px)');
    const onWide = () => wide.matches && setOpen(false);
    wide.addEventListener('change', onWide);
    return () => {
      document.body.style.overflow = overflow;
      wide.removeEventListener('change', onWide);
    };
  }, [open]);

  // Escape closes; Tab stays inside the sheet.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
      return;
    }
    if (e.key !== 'Tab' || !sheet.current) return;
    const items = sheet.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])');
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

  // Any link inside the sheet (page, language, call, WhatsApp) closes it.
  const onSheetClick = (e: MouseEvent<HTMLDivElement>) => {
    if (e.target instanceof Element && e.target.closest('a')) setOpen(false);
  };

  const contacts = [
    { href: contact.phone, label: t('call'), icon: Phone, external: false },
    { href: contact.whatsapp, label: t('whatsapp'), icon: MessageCircle, external: true },
    { href: contact.email, label: t('email'), icon: Mail, external: false },
  ].filter((c): c is { href: string; label: string; icon: LucideIcon; external: boolean } => c.href !== null);

  return (
    <>
      <nav
        aria-label={t('tabsLabel')}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-mist/15 bg-night/95 pb-safe backdrop-blur-md md:hidden"
      >
        <ul className="mx-auto grid h-[4.5rem] max-w-lg grid-cols-5 px-1">
          {TABS.map(({ key, label, icon: Icon }) => {
            const active = !open && isActivePath(pathname, ROUTES[key]);
            const plan = key === 'plan';
            return (
              <li key={key}>
                <Link href={ROUTES[key]} aria-current={active ? 'page' : undefined} className={cn(TAB, active && TAB_ACTIVE)}>
                  {plan ? (
                    // The one primary action keeps the sun colour, as it does in the desktop header.
                    <span className="flex h-7 w-11 items-center justify-center rounded-[9px] bg-sun text-night">
                      <Icon aria-hidden className="size-[1.15rem]" strokeWidth={2} />
                    </span>
                  ) : (
                    <span className="flex h-7 items-center">
                      <Icon aria-hidden className="size-[1.35rem]" strokeWidth={1.6} />
                    </span>
                  )}
                  <span className="max-w-full truncate px-0.5">{t(label)}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              ref={menuButton}
              type="button"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
              className={cn(TAB, open && TAB_ACTIVE)}
            >
              <span className="flex h-7 items-center">
                <Menu aria-hidden className="size-[1.35rem]" strokeWidth={1.6} />
              </span>
              <span>{t('menu')}</span>
            </button>
          </li>
        </ul>
      </nav>

      {open && (
        <div
          ref={sheet}
          role="dialog"
          aria-modal="true"
          aria-label={t('sheetLabel')}
          onKeyDown={onKeyDown}
          onClick={onSheetClick}
          className="fixed inset-0 z-50 flex h-dvh flex-col overflow-hidden bg-night text-sand motion-safe:animate-[rise-in_0.35s_var(--ease-out-soft)_both] md:hidden"
        >
          {/* The mountain, low in the frame and dimmed, so the menu is not a flat colour. */}
          <Image src={photo.src} alt="" fill sizes="100vw" quality={45} className="-z-10 object-cover object-[60%_30%] opacity-30" />
          <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-night/60 via-night/90 to-night" />

          <div className="flex h-16 shrink-0 items-center justify-between px-safe pt-safe box-content">
            <Link href="/" aria-label={t('homeLink')} className="rounded-[6px]">
              <Logo className="h-11 w-auto" />
            </Link>
            <button
              ref={closeButton}
              type="button"
              onClick={close}
              aria-label={t('close')}
              className="-mr-2 flex size-11 items-center justify-center rounded-[10px] text-paper transition-colors hover:bg-paper/5"
            >
              <X aria-hidden className="size-6" strokeWidth={1.6} />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-safe pb-6">
            <ul className="mt-2">
              {SHEET_MAIN.map((key, i) => {
                const current = isActivePath(pathname, ROUTES[key]);
                return (
                  <li
                    key={key}
                    className="border-b border-mist/12 motion-safe:animate-[rise-in_0.5s_var(--ease-out-soft)_both]"
                    style={{ animationDelay: `${80 + i * 45}ms` }}
                  >
                    <Link
                      href={ROUTES[key]}
                      aria-current={current ? 'page' : undefined}
                      className="flex min-h-[3.4rem] items-baseline gap-4 py-2.5"
                    >
                      <span aria-hidden className="w-5 text-xs tabular-nums text-mist/55">
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className={cn('font-display text-[1.75rem] leading-none', current ? 'text-sun' : 'text-paper')}>
                        {t(key)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <ul className="mt-5 grid grid-cols-2 gap-x-6">
              {SHEET_REST.map((key) => {
                const current = isActivePath(pathname, ROUTES[key]);
                return (
                  <li key={key}>
                    <Link
                      href={ROUTES[key]}
                      aria-current={current ? 'page' : undefined}
                      className={cn('flex min-h-11 items-center text-[1.02rem]', current ? 'text-sun' : 'text-mist')}
                    >
                      {t(key)}
                    </Link>
                  </li>
                );
              })}
            </ul>

            {contacts.length > 0 && (
              <div className="mt-6">
                <p className="text-sm text-mist/65">{t('contactLabel')}</p>
                <ul className="mt-2.5 flex gap-2.5">
                  {contacts.map(({ href, label, icon: Icon, external }) => (
                    <li key={label} className="min-w-0 flex-1">
                      <a
                        href={href}
                        {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                        className="flex min-h-12 items-center justify-center gap-2 rounded-[10px] border border-mist/20 bg-night/50 px-2 text-sm font-medium text-paper"
                      >
                        <Icon aria-hidden className="size-4 shrink-0 text-sun" strokeWidth={1.75} />
                        <span className="truncate">{label}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <LocaleSwitcher enabled={enabledLocales} variant="list" className="mt-5" />
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-2.5 border-t border-mist/15 bg-night/90 px-safe pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
            <Link href={ROUTES.plan} className={buttonClass('primary', 'md', 'px-3 text-center')}>
              {t('plan')}
            </Link>
            <Link href={ROUTES.requestQuote} className={buttonClass('secondary', 'md', 'px-3 text-center')}>
              {t('requestQuote')}
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
