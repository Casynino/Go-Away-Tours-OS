'use client';

import { useCallback, useId, useRef, useState, type MouseEvent } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, ChevronDown, Globe } from 'lucide-react';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import type { AppLocale } from '@/i18n/routing';
import { ALL_LOCALES, LOCALE_LABELS } from '@/lib/locales';
import { cn } from '@/lib/cn';
import { useDismiss } from './useDismiss';

type Props = {
  /** settings.site.enabledLocales */
  enabled: readonly AppLocale[];
  /** "menu" is the compact header control, "list" lays the languages out in a row. */
  variant?: 'menu' | 'list';
  className?: string;
};

/** Switches language and stays on the same page. Hidden when only one language is switched on. */
export function LocaleSwitcher({ enabled, variant = 'menu', className }: Props) {
  const t = useTranslations('common');
  const current = useLocale() as AppLocale;
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const listId = useId();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, wrap, button);

  const locales = ALL_LOCALES.filter((l) => enabled.includes(l) || l === current);
  if (locales.length < 2) return null;

  // usePathname has no query string; keep it (for example /request-quote?tour=...) when switching.
  const keepQuery = (locale: AppLocale) => (e: MouseEvent<HTMLAnchorElement>) => {
    setOpen(false);
    const { search } = window.location;
    if (!search || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    router.replace(`${pathname}${search}`, { locale });
  };

  if (variant === 'list') {
    return (
      <nav aria-label={t('language')} className={className}>
        <ul className="flex flex-wrap gap-x-5 gap-y-1">
          {locales.map((l) => (
            <li key={l}>
              <Link
                href={pathname}
                locale={l}
                hrefLang={l}
                lang={l}
                onClick={keepQuery(l)}
                aria-current={l === current ? 'true' : undefined}
                className="inline-flex min-h-11 items-center border-b border-transparent text-sm text-mist transition-colors hover:text-paper aria-[current=true]:border-sun aria-[current=true]:text-paper"
              >
                {LOCALE_LABELS[l]}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <div ref={wrap} className={cn('relative', className)}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${t('language')}: ${LOCALE_LABELS[current]}`}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2.5 text-sm font-semibold text-paper/90 transition-colors hover:bg-paper/10 hover:text-paper"
      >
        <Globe aria-hidden className="size-4" strokeWidth={1.75} />
        <span className="uppercase">{current}</span>
        <ChevronDown aria-hidden className={cn('size-3.5 transition-transform duration-200', open && 'rotate-180')} />
      </button>
      {open && (
        <ul
          id={listId}
          className="absolute right-0 top-full mt-2 w-44 rounded-[18px] border border-paper/10 bg-night p-1.5 shadow-[0_18px_40px_-20px_rgb(0_0_0/0.8)] motion-safe:animate-[rise-in_0.25s_var(--ease-out-soft)_both]"
        >
          {locales.map((l) => (
            <li key={l}>
              <Link
                href={pathname}
                locale={l}
                hrefLang={l}
                lang={l}
                onClick={keepQuery(l)}
                aria-current={l === current ? 'true' : undefined}
                className="flex min-h-11 items-center justify-between rounded-[12px] px-3 text-[0.95rem] text-mist transition-colors hover:bg-paper/[0.07] hover:text-paper aria-[current=true]:text-paper"
              >
                {LOCALE_LABELS[l]}
                {l === current && <Check aria-hidden className="size-4 text-sun" />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
