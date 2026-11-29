'use client';

// What a visitor sees once a form has been saved: one small glass panel with the reference (and a copy control),
// what happens next and where to go meanwhile. It states plainly that nothing is booked yet.
// Usage: <Confirmation kind="quote" reference="GA-B-7K3Q9X" focus />

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { ButtonLink } from '@/components/site/ButtonLink';
import { PlainNote, quietLinkClass } from './fields';
import styles from './enquiries.module.css';

export type ConfirmationKind = 'contact' | 'planner' | 'quote';

type Props = { kind: ConfirmationKind; reference: string; /** Move keyboard focus here (after a send without a page load). */ focus?: boolean; className?: string };

const STEPS = ['read', 'reply', 'confirm'] as const;
const LINKS = [
  { key: 'tours', href: '/tours' },
  { key: 'guide', href: '/travel-guide' },
  { key: 'home', href: '/' },
] as const;

export function Confirmation({ kind, reference, focus = false, className }: Props) {
  const t = useTranslations('forms.confirm');
  const ref = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!focus || !ref.current) return;
    ref.current.focus({ preventScroll: true });
    ref.current.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [focus]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div ref={ref} tabIndex={-1} role="status" className={cn('glass @container scroll-mt-24 p-4 outline-none sm:p-6', className)}>
      <div className="grid gap-x-8 gap-y-5 @xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[0.8125rem] font-medium text-sun">
            <svg aria-hidden viewBox="0 0 32 32" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="16" cy="16" r="13.5" pathLength="1" className={styles.drawRing} />
              <path d="m10 16.5 4.2 4.2L22.5 12" pathLength="1" className={styles.drawTick} />
            </svg>
            {t('eyebrow')}
          </p>
          <h2 className="mt-2 font-display text-[1.5rem] leading-[1.1] text-paper sm:text-[1.75rem]">{t(`title.${kind}`)}</h2>
          <p className={cn(styles.follow, 'mt-2 text-[0.875rem] leading-relaxed text-sand/90')} style={{ ['--follow' as string]: '100ms' }}>
            {t(`lead.${kind}`)}
          </p>

          {/* The reference, with a copy control. */}
          <div
            className={cn(styles.follow, 'mt-4 flex items-center justify-between gap-3 rounded-[10px] border border-sun/40 bg-night/45 py-2.5 pl-3.5 pr-2.5')}
            style={{ ['--follow' as string]: '180ms' }}
          >
            <div className="min-w-0">
              <p className="text-xs text-mist">{t('referenceLabel')}</p>
              <p className="mt-0.5 break-all font-mono text-[1.25rem] font-semibold leading-tight tracking-[0.04em] text-paper">{reference}</p>
            </div>
            <button
              type="button"
              onClick={copy}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] border border-white/20 px-3 text-[0.8125rem] font-semibold text-paper transition-colors after:absolute after:-inset-1 hover:border-sun hover:text-sun relative"
            >
              {copied ? <Check aria-hidden className="size-4 text-sun" /> : <Copy aria-hidden className="size-4" />}
              <span aria-live="polite">{copied ? t('copied') : t('copy')}</span>
            </button>
          </div>
          <p className="mt-1.5 text-xs text-mist/80">{t('referenceHint')}</p>
        </div>

        <div className="min-w-0 @xl:border-l @xl:border-white/10 @xl:pl-8">
          <h3 className="font-sans text-[0.8125rem] font-semibold tracking-normal text-mist">{t('nextTitle')}</h3>
          <ol className="mt-3 space-y-3">
            {STEPS.map((step, i) => (
              <li key={step} className={cn(styles.follow, 'flex gap-3')} style={{ ['--follow' as string]: `${260 + i * 90}ms` }}>
                <span aria-hidden className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-sun text-[0.6875rem] font-bold text-night">
                  {i + 1}
                </span>
                <span className="min-w-0">
                  <span className="block text-[0.875rem] font-semibold leading-snug text-paper">{t(`steps.${step}.title`)}</span>
                  <span className="mt-0.5 block text-[0.8125rem] leading-snug text-mist">{t(`steps.${step}.body`)}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>

      <div className="mt-5 border-t border-white/10 pt-4">
        <PlainNote>{t('notConfirmed')}</PlainNote>
        <ul className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
          {LINKS.map((link, i) => (
            <li key={link.key}>
              {i === 0 ? (
                <ButtonLink href={link.href}>
                  {t(`links.${link.key}`)}
                  <ArrowRight aria-hidden className="size-4" />
                </ButtonLink>
              ) : (
                <Link href={link.href} className={quietLinkClass}>
                  {t(`links.${link.key}`)}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
