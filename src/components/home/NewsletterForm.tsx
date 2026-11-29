'use client';
// The newsletter sign-up form. Reads its own text (home.newsletter), so it can be dropped in anywhere on a
// night surface, for example the footer: <Footer><NewsletterForm /></Footer>.

import { useId } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { CircleCheck } from 'lucide-react';
import { subscribeToNewsletter } from '@/app/[locale]/(site)/newsletter-actions';
import { FormMessage, SubmitButton, TextField, useFormAction } from '@/components/ui/form';
import { cn } from '@/lib/cn';

export function NewsletterForm({ className }: { className?: string }) {
  const t = useTranslations('home.newsletter');
  const locale = useLocale();
  const fieldId = useId();
  const form = useFormAction(subscribeToNewsletter);

  if (form.state.ok) {
    return (
      <p role="status" className={cn('rise-in flex items-start gap-3 text-[1.0625rem] leading-relaxed text-paper', className)}>
        <CircleCheck className="mt-1 size-5 shrink-0 text-sun" strokeWidth={1.75} aria-hidden />
        {form.state.message}
      </p>
    );
  }

  return (
    <form onSubmit={form.onSubmit} noValidate className={className}>
      <input type="hidden" name="locale" value={locale} />
      {/* Honeypot: hidden from people, tempting to bots. */}
      <input type="text" name="company_site" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start">
        <TextField
          id={`newsletter-${fieldId}`}
          label={t('emailLabel')}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          placeholder={t('placeholder')}
          defaultValue={form.state.values?.email}
          error={form.state.errors?.email}
        />
        {/* The top margin equals the label's height, so the button lines up with the input. */}
        <SubmitButton variant="link" pending={form.pending} className="sm:mt-[1.625rem]">
          {t('submit')}
        </SubmitButton>
      </div>

      <FormMessage state={form.state} className="mt-3" />
      <p className="mt-3 text-sm text-mist/80">{t('privacy')}</p>
    </form>
  );
}
