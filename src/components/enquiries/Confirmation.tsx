'use client';

// What a visitor sees once a form has been saved: the reference, what happens next and where to go meanwhile.
// It states plainly that nothing is booked yet. Usage: <Confirmation kind="quote" reference="GA-B-7K3Q9X" focus />

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { ButtonLink } from '@/components/site/ButtonLink';
import { PlainNote } from './fields';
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
    <div ref={ref} tabIndex={-1} role="status" className={cn('relative scroll-mt-24 text-ink outline-none', className)}>
      <p
        aria-hidden
        className={cn(
          styles.stamp,
          'absolute right-0 top-0 rounded-[10px] border-2 border-teal/70 px-3 py-1 font-script text-[1.5rem] leading-none text-teal sm:text-[1.75rem]',
        )}
      >
        {t('stamp')}
      </p>

      <p className="flex items-center gap-2.5 text-[0.9375rem] font-semibold text-teal">
        <svg aria-hidden viewBox="0 0 32 32" className="size-8 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="16" cy="16" r="14" pathLength="1" className={styles.drawRing} />
          <path d="m10 16.5 4.2 4.2L22.5 12" pathLength="1" className={styles.drawTick} />
        </svg>
        {t('eyebrow')}
      </p>
      <h2 className="mt-4 max-w-[15ch] text-[clamp(1.85rem,4.4vw,3rem)] leading-[1.05]">{t(`title.${kind}`)}</h2>
      <p className={cn(styles.follow, 'mt-3 max-w-[52ch] text-base leading-relaxed text-ink/75 md:text-[1.0625rem]')} style={{ ['--follow' as string]: '120ms' }}>
        {t(`lead.${kind}`)}
      </p>

      {/* The reference, kept like a ticket stub. */}
      <div
        className={cn(styles.follow, 'mt-6 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 rounded-[20px] border border-ink/10 bg-sand/60 px-4 py-4 sm:px-6 sm:py-5')}
        style={{ ['--follow' as string]: '220ms' }}
      >
        <div className="min-w-0">
          <p className="text-sm text-ink/60">{t('referenceLabel')}</p>
          <p className="mt-0.5 break-all font-mono text-[clamp(1.45rem,6.4vw,2rem)] font-semibold leading-tight tracking-[0.05em] text-ink">{reference}</p>
          <p className="mt-1 text-sm text-ink/60">{t('referenceHint')}</p>
        </div>
        <button
          type="button"
          onClick={copy}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-ink/20 bg-paper px-4 text-[0.9375rem] font-semibold text-ink transition-colors hover:border-teal hover:text-teal"
        >
          {copied ? <Check aria-hidden className="size-4 text-teal" /> : <Copy aria-hidden className="size-4" />}
          <span aria-live="polite">{copied ? t('copied') : t('copy')}</span>
        </button>
      </div>

      <h3 className="mt-8 font-sans text-[0.9375rem] font-semibold tracking-normal text-ink">{t('nextTitle')}</h3>
      {/* A dot-and-line timeline: down the page on phones, across it from tablets up. */}
      <ol className="mt-4 md:grid md:grid-cols-3 md:gap-x-6">
        {STEPS.map((step, i) => (
          <li key={step} className={cn(styles.follow, 'relative pb-5 pl-10 last:pb-0 md:pb-0 md:pl-0 md:pt-10')} style={{ ['--follow' as string]: `${320 + i * 110}ms` }}>
            {i < STEPS.length - 1 && <span aria-hidden className="absolute bottom-0 left-[0.8125rem] top-8 w-px bg-ink/15 md:bottom-auto md:left-9 md:right-[-0.75rem] md:top-[0.8125rem] md:h-px md:w-auto" />}
            <span aria-hidden className="absolute left-0 top-0 grid size-[1.6875rem] place-items-center rounded-full border border-teal/50 bg-paper text-[0.8125rem] font-semibold text-teal">
              {i + 1}
            </span>
            <p className="font-semibold leading-snug text-ink">{t(`steps.${step}.title`)}</p>
            <p className="mt-1 text-[0.9375rem] leading-relaxed text-ink/70">{t(`steps.${step}.body`)}</p>
          </li>
        ))}
      </ol>

      <PlainNote className="mt-7">{t('notConfirmed')}</PlainNote>

      <ul className="mt-6 flex flex-col gap-x-6 gap-y-1 sm:flex-row sm:flex-wrap sm:items-center">
        {LINKS.map((link, i) => (
          <li key={link.key}>
            {i === 0 ? (
              <ButtonLink href={link.href} tone="paper" fullOnPhone className="max-sm:w-full">
                {t(`links.${link.key}`)}
                <ArrowRight aria-hidden className="size-4" />
              </ButtonLink>
            ) : (
              <Link
                href={link.href}
                className="group/next inline-flex min-h-11 items-center gap-1.5 font-semibold text-teal transition-colors hover:text-forest"
              >
                {t(`links.${link.key}`)}
                <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/next:translate-x-1" />
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
