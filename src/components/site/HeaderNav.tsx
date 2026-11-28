'use client';

import { useCallback, useId, useRef, useState, type FocusEvent, type KeyboardEvent } from 'react';
import Image from 'next/image';
import { ChevronDown } from 'lucide-react';
import { Link, usePathname } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { isActivePath } from './nav';
import { useDismiss } from './useDismiss';

const LINK =
  'relative inline-flex min-h-11 items-center gap-1 px-2.5 text-[0.95rem] font-medium text-paper/85 transition-colors hover:text-paper lg:px-3.5 ' +
  // The underline draws in from the left; it stays for the current page.
  'after:absolute after:inset-x-2.5 after:bottom-2 after:h-px after:origin-left after:scale-x-0 after:bg-sun after:transition-transform after:duration-300 hover:after:scale-x-100 lg:after:inset-x-3.5';
const LINK_ACTIVE = 'text-paper after:scale-x-100';

export function NavLink({ href, label }: { href: string; label: string }) {
  const active = isActivePath(usePathname(), href);
  return (
    <Link href={href} aria-current={active ? 'page' : undefined} className={cn(LINK, active && LINK_ACTIVE)}>
      {label}
    </Link>
  );
}

export type MoreItem = { href: string; label: string; hint: string; hideFromLg?: boolean };
export type MoreGroup = { title: string; items: MoreItem[] };

type MoreProps = {
  label: string;
  groups: MoreGroup[];
  note: string;
  photo: { src: string; alt: string };
};

/** The "More" disclosure: a button that opens a full-width panel of the remaining pages. */
export function MoreMenu({ label, groups, note, photo }: MoreProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, close, wrap, button);

  const active = groups.some((g) => g.items.some((i) => !i.hideFromLg && isActivePath(pathname, i.href)));

  // Tabbing past the last link closes the panel. A null relatedTarget is a mouse press, handled by useDismiss.
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (e.relatedTarget instanceof Node && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  };
  const onButtonKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key !== 'ArrowDown') return;
    e.preventDefault();
    setOpen(true);
    requestAnimationFrame(() => panel.current?.querySelector('a')?.focus());
  };

  return (
    <div ref={wrap} data-more-open={open} onBlur={onBlur}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={onButtonKey}
        className={cn(LINK, (active || open) && LINK_ACTIVE)}
      >
        {label}
        <ChevronDown aria-hidden className={cn('size-3.5 transition-transform duration-200', open && 'rotate-180')} />
      </button>

      {open && (
        <div
          ref={panel}
          id={panelId}
          className="absolute inset-x-0 top-full max-h-[calc(100dvh-5rem)] overflow-y-auto border-y border-mist/15 bg-night"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-12 gap-x-8 px-safe py-8 motion-safe:animate-[rise-in_0.35s_var(--ease-out-soft)_both] lg:gap-x-12 lg:px-10 lg:py-10">
            <figure className="relative col-span-4 min-h-52 overflow-hidden rounded-[14px] lg:col-span-4">
              <Image src={photo.src} alt={photo.alt} fill sizes="(min-width: 1280px) 400px, 33vw" quality={60} className="object-cover" />
              <div aria-hidden className="absolute inset-0 bg-linear-to-t from-night/80 via-night/10 to-transparent" />
              <figcaption className="absolute bottom-4 left-5 right-5 -rotate-2 font-script text-[1.7rem] leading-none text-sun">
                {note}
              </figcaption>
            </figure>

            <div className="col-span-8 grid grid-cols-3 gap-x-6 lg:gap-x-10">
              {groups.map((group) => (
                <div key={group.title}>
                  <p className="border-b border-mist/15 pb-3 text-sm text-mist/70">{group.title}</p>
                  <ul className="mt-2">
                    {group.items.map((item) => {
                      const current = isActivePath(pathname, item.href);
                      return (
                        <li key={item.href} className={item.hideFromLg ? 'lg:hidden' : undefined}>
                          <Link
                            href={item.href}
                            aria-current={current ? 'page' : undefined}
                            onClick={close}
                            className="group/item block rounded-[10px] py-2.5"
                          >
                            <span
                              className={cn(
                                'block font-display text-[1.35rem] leading-tight transition-colors group-hover/item:text-sun',
                                current ? 'text-sun' : 'text-paper',
                              )}
                            >
                              {item.label}
                            </span>
                            <span className="mt-0.5 block text-sm leading-snug text-mist/75">{item.hint}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
