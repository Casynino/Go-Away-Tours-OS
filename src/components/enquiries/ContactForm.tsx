'use client';

// The contact form. Sends through the `send` server action when JavaScript is running, and as a plain form
// post through `sendPlain` when it is not. On success it is replaced by the confirmation panel.

import { useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import { SubmitButton, useFormAction, type FormState } from '@/components/ui/form';
import { cn } from '@/lib/cn';
import { Confirmation } from './Confirmation';
import { GuardFields } from './GuardFields';
import { Field, Notice, TextArea, paperSubmitClass } from './fields';

type Props = {
  locale: string;
  token: string;
  send: (prev: FormState, formData: FormData) => Promise<FormState>;
  sendPlain: (formData: FormData) => Promise<void>;
  /** Shown above the form when a plain post came back with a problem. */
  failure?: string;
};

export function ContactForm({ locale, token, send, sendPlain, failure }: Props) {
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
    return <Confirmation kind="contact" reference={state.values.reference} focus />;
  }

  const shown: FormState = state.message ? state : failure ? { ok: false, message: failure } : {};

  return (
    <div className="@container">
      <form ref={formRef} action={sendPlain} onSubmit={form.onSubmit} noValidate className="relative grid gap-x-5 gap-y-5 @xl:grid-cols-2">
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
        <Field label={t('subject')} name="subject" maxLength={160} optional={f('fields.optional')} error={errors.subject} className="@xl:col-span-2" />
        <TextArea label={t('message')} name="message" required rows={5} maxLength={4000} hint={t('messageHint')} error={errors.message} className="@xl:col-span-2" />

        <Notice state={shown} className="@xl:col-span-2" />
        <div className="flex flex-col gap-x-6 gap-y-3 @xl:col-span-2 @xl:flex-row @xl:items-center">
          <SubmitButton pending={form.pending} className={cn(paperSubmitClass, 'w-full @xl:w-auto')}>
            {form.pending ? f('sending') : t('send')}
            {!form.pending && <ArrowRight aria-hidden className="size-4" />}
          </SubmitButton>
          <p className="text-center text-sm leading-relaxed text-ink/60 @xl:max-w-[40ch] @xl:text-left">{f('privacy')}</p>
        </div>
      </form>
    </div>
  );
}
