'use client';

// The contact form, in one small glass panel. Sends through the `send` server action when JavaScript is running,
// and as a plain form post through `sendPlain` when it is not. On success it is replaced by the confirmation panel.

import { useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import { SubmitButton, useFormAction, type FormState } from '@/components/ui/form';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { Confirmation } from './Confirmation';
import { GuardFields } from './GuardFields';
import { Field, Notice, TextArea, quietLinkClass, submitClass } from './fields';

type Props = {
  locale: string;
  token: string;
  send: (prev: FormState, formData: FormData) => Promise<FormState>;
  sendPlain: (formData: FormData) => Promise<void>;
  /** Shown above the form when a plain post came back with a problem. */
  failure?: string;
  /** The quiet link beside the title, to the quote form. */
  quoteLabel: string;
  className?: string;
};

export function ContactForm({ locale, token, send, sendPlain, failure, quoteLabel, className }: Props) {
  const t = useTranslations('contact.form');
  const f = useTranslations('forms');
  const form = useFormAction(send);
  const { state } = form;
  const errors = state.errors ?? {};
  const formRef = useRef<HTMLFormElement>(null);

  // After the server refuses something, put the keyboard on the first field it marked.
  useEffect(() => {
    const first = Object.keys(state.errors ?? {})[0];
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }, [state]);

  if (state.ok && state.values?.reference) {
    return <Confirmation kind="contact" reference={state.values.reference} focus className={className} />;
  }

  const shown: FormState = state.message ? state : failure ? { ok: false, message: failure } : {};

  return (
    <div className={cn('glass @container p-4 sm:p-6', className)}>
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="contact-form-heading" className="font-display text-[1.5rem] leading-[1.1] text-paper sm:text-[1.75rem]">
          {t('title')}
        </h2>
        <Link href="/request-quote" className={cn(quietLinkClass, 'shrink-0 max-sm:hidden')}>
          {quoteLabel}
        </Link>
      </div>
      <p className="mt-1.5 max-w-[60ch] text-[0.875rem] leading-relaxed text-mist">{t('intro')}</p>

      <form ref={formRef} action={sendPlain} onSubmit={form.onSubmit} noValidate className="relative mt-5 grid gap-x-4 gap-y-4 @md:grid-cols-2">
        <GuardFields locale={locale} token={token} trapLabel={f('trap')} />
        <Field label={f('fields.fullName')} name="fullName" autoComplete="name" required maxLength={120} error={errors.fullName} />
        <Field label={f('fields.email')} name="email" type="email" autoComplete="email" inputMode="email" required maxLength={200} error={errors.email} />
        <Field
          label={f('fields.phone')}
          name="phone"
          type="tel"
          autoComplete="tel"
          inputMode="tel"
          maxLength={32}
          optional={f('fields.optional')}
          hint={f('fields.phoneHint')}
          error={errors.phone}
        />
        <Field label={f('fields.country')} name="country" autoComplete="country-name" maxLength={80} optional={f('fields.optional')} error={errors.country} />
        <Field label={t('subject')} name="subject" maxLength={160} optional={f('fields.optional')} error={errors.subject} className="@md:col-span-2" />
        <TextArea label={t('message')} name="message" required rows={5} maxLength={4000} hint={t('messageHint')} error={errors.message} className="@md:col-span-2" />

        <Notice state={shown} className="@md:col-span-2" />
        <div className="flex flex-col gap-x-5 gap-y-2.5 @md:col-span-2 @md:flex-row @md:items-center">
          <SubmitButton variant="link" pending={form.pending} className={cn(submitClass, 'w-full @md:w-auto')}>
            {form.pending ? f('sending') : t('send')}
            {!form.pending && <ArrowRight aria-hidden className="size-4" />}
          </SubmitButton>
          <p className="text-[0.8125rem] leading-relaxed text-mist/80">{f('privacy')}</p>
        </div>
      </form>
    </div>
  );
}
