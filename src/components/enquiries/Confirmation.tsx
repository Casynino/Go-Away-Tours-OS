'use client';

// What a visitor sees once a form has been saved: the reference, what happens next and where to go meanwhile.
// It states plainly that nothing is booked yet. Usage: <Confirmation kind="quote" reference="GA-B-7K3Q9X" focus />

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight, Check, Copy } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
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
    <div
      ref={ref}
      tabIndex={-1}
      role="status"
      className={cn(
        'relative scroll-mt-28 overflow-hidden rounded-[14px] border border-ink/12 bg-paper px-5 py-8 text-ink outline-none sm:px-9 sm:py-11',
        className,
      )}
    >
      <div aria-hidden className="contour-lines pointer-events-none absolute inset-0 opacity-70" />

      <div className="relative">
        <p
          aria-hidden
          className={cn(
            styles.stamp,
            'absolute -top-1 right-0 rounded-[10px] border-2 border-teal/70 px-3 py-1 font-script text-[1.6rem] leading-none text-teal sm:right-2',
          )}
        >
          {t('stamp')}
        </p>

        <p className="eyebrow !text-teal">{t('eyebrow')}</p>
        <h2 className="mt-3 max-w-[16ch] text-[clamp(1.9rem,4.2vw,3rem)] leading-[1.05]">{t(`title.${kind}`)}</h2>
        <p className={cn(styles.follow, 'mt-4 max-w-[52ch] text-[1.0625rem] leading-relaxed text-ink/75')} style={{ ['--follow' as string]: '120ms' }}>
          {t(`lead.${kind}`)}
        </p>

        <div
          className={cn(styles.follow, 'mt-7 flex flex-wrap items-end justify-between gap-4 border-y border-ink/15 py-5')}
          style={{ ['--follow' as string]: '220ms' }}
        >
          <div>
            <p className="text-sm text-ink/60">{t('referenceLabel')}</p>
            <p className="mt-1 font-mono text-[clamp(1.5rem,5vw,2.1rem)] font-semibold tracking-[0.06em] text-ink">{reference}</p>
            <p className="mt-1 text-sm text-ink/60">{t('referenceHint')}</p>
          </div>
          <button
            type="button"
            onClick={copy}
            className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-ink/25 px-4 text-[0.9375rem] font-semibold text-ink transition-colors hover:border-teal hover:bg-teal/10"
          >
            {copied ? <Check aria-hidden className="size-4 text-teal" /> : <Copy aria-hidden className="size-4" />}
            <span aria-live="polite">{copied ? t('copied') : t('copy')}</span>
          </button>
        </div>

        <h3 className="mt-8 font-sans text-[0.9375rem] font-semibold tracking-normal text-ink">{t('nextTitle')}</h3>
        <ol className="mt-4 grid gap-5 sm:grid-cols-3 sm:gap-7">
          {STEPS.map((step, i) => (
            <li key={step} className={cn(styles.follow, 'relative border-t border-ink/15 pt-4')} style={{ ['--follow' as string]: `${320 + i * 110}ms` }}>
              <span aria-hidden className="font-display text-[1.75rem] leading-none text-teal">
                {i + 1}
              </span>
              <p className="mt-2 font-semibold text-ink">{t(`steps.${step}.title`)}</p>
              <p className="mt-1 text-[0.9375rem] leading-relaxed text-ink/70">{t(`steps.${step}.body`)}</p>
            </li>
          ))}
        </ol>

        <p className="mt-8 rounded-[10px] border-l-4 border-sun bg-sand/70 px-4 py-3 text-[0.9375rem] leading-relaxed text-ink/85">{t('notConfirmed')}</p>

        <ul className="mt-7 flex flex-wrap gap-x-7 gap-y-1">
          {LINKS.map((link) => (
            <li key={link.key}>
              <Link
                href={link.href}
                className="group/next inline-flex min-h-11 items-center gap-2 border-b border-teal/40 font-semibold text-teal transition-colors hover:border-teal"
              >
                {t(`links.${link.key}`)}
                <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/next:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
