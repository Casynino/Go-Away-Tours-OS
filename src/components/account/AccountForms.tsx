'use client';

import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { chooseNewPassword, customerLogin, customerRegister, forgotPassword, saveNewPassword, saveProfile } from '@/app/[locale]/(site)/account/actions';
import { Field, Notice } from '@/components/enquiries/fields';
import { SubmitButton, useFormAction, type FormState } from '@/components/ui/form';

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

function AccountForm({ action, submit, children, hidden, once }: { action: Action; submit: string; children: (state: FormState) => ReactNode; hidden?: Record<string, string>; once?: boolean }) {
  const { state, onSubmit, pending } = useFormAction(action);
  const locale = useLocale();
  return (
    <form onSubmit={onSubmit} className="grid gap-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      {Object.entries(hidden ?? {}).map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
      {children(state)}
      <Notice state={state} />
      {!(once && state.ok) && (
        <SubmitButton variant="link" pending={pending} className="justify-self-start">{submit}</SubmitButton>
      )}
    </form>
  );
}

export function LoginFields() {
  const t = useTranslations('account');
  return (
    <AccountForm action={customerLogin} submit={t('action.login')}>
      {(state) => (
        <>
          <Field label={t('field.email')} name="email" type="email" autoComplete="username" defaultValue={state.values?.email} error={state.errors?.email} />
          <Field label={t('field.password')} name="password" type="password" autoComplete="current-password" error={state.errors?.password} />
        </>
      )}
    </AccountForm>
  );
}

export function RegisterFields() {
  const t = useTranslations('account');
  return (
    <AccountForm action={customerRegister} submit={t('action.register')}>
      {(state) => (
        <>
          <Field label={t('field.name')} name="name" autoComplete="name" defaultValue={state.values?.name} error={state.errors?.name} />
          <Field label={t('field.email')} name="email" type="email" autoComplete="email" defaultValue={state.values?.email} error={state.errors?.email} />
          <Field label={t('field.password')} name="password" type="password" autoComplete="new-password" hint={t('intro.reset')} error={state.errors?.password} />
        </>
      )}
    </AccountForm>
  );
}

export function ForgotFields() {
  const t = useTranslations('account');
  return (
    <AccountForm action={forgotPassword} submit={t('action.forgot')} once>
      {(state) => <Field label={t('field.email')} name="email" type="email" autoComplete="email" error={state.errors?.email} />}
    </AccountForm>
  );
}

export function ResetFields({ token }: { token: string }) {
  const t = useTranslations('account');
  return (
    <AccountForm action={chooseNewPassword} submit={t('action.reset')} hidden={{ token }} once>
      {(state) => <Field label={t('field.newPassword')} name="password" type="password" autoComplete="new-password" error={state.errors?.password} />}
    </AccountForm>
  );
}

export function ProfileFields({ name, phone, country }: { name: string; phone: string; country: string }) {
  const t = useTranslations('account');
  return (
    <AccountForm action={saveProfile} submit={t('action.save')}>
      {(state) => (
        <>
          <Field label={t('field.name')} name="name" autoComplete="name" defaultValue={name} error={state.errors?.name} />
          <Field label={t('field.phone')} name="phone" type="tel" autoComplete="tel" defaultValue={phone} error={state.errors?.phone} />
          <Field label={t('field.country')} name="country" autoComplete="country-name" defaultValue={country} error={state.errors?.country} />
        </>
      )}
    </AccountForm>
  );
}

export function PasswordFields() {
  const t = useTranslations('account');
  return (
    <AccountForm action={saveNewPassword} submit={t('action.reset')}>
      {(state) => (
        <>
          <Field label={t('field.currentPassword')} name="current" type="password" autoComplete="current-password" error={state.errors?.current} />
          <Field label={t('field.newPassword')} name="password" type="password" autoComplete="new-password" hint={t('intro.reset')} error={state.errors?.password} />
        </>
      )}
    </AccountForm>
  );
}
