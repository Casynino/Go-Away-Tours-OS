'use client';

import type { ReactNode } from 'react';
import { FormMessage, SubmitButton, TextField, useFormAction, type FormState } from '@/components/ui/form';
import { saveCommerce, saveCompany, saveSite, saveSocial } from './actions';

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;

function Section({ id, title, intro, action, children }: { id: string; title: string; intro: string; action: Action; children: (state: FormState) => ReactNode }) {
  const { state, onSubmit, pending } = useFormAction(action);
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="panel scroll-mt-24 p-5 sm:p-7">
      <h2 id={`${id}-title`} className="text-paper">
        {title}
      </h2>
      <p className="mt-1.5 max-w-2xl text-sm text-mist">{intro}</p>
      <form onSubmit={onSubmit} className="mt-5" noValidate>
        {children(state)}
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <SubmitButton pending={pending}>Save</SubmitButton>
          <FormMessage state={state} />
        </div>
      </form>
    </section>
  );
}

function Check({ name, value, label, defaultChecked, locked }: { name: string; value: string; label: string; defaultChecked: boolean; locked?: boolean }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[10px] border border-mist/20 px-3.5 text-sm font-medium text-sand has-[:checked]:border-sun/60 has-[:checked]:bg-sun/10">
      {/* A locked box still has to be submitted, so it is read-only rather than disabled. */}
      <input type="checkbox" name={name} value={value} defaultChecked={defaultChecked} onClick={locked ? (e) => e.preventDefault() : undefined} aria-readonly={locked} className="size-4 accent-[#e8a23c]" />
      {label}
    </label>
  );
}

export type CompanyValues = { name: string; tagline: string; phone: string; whatsapp: string; email: string; bookingEmail: string; address: string; openingHours: string };

export function CompanyForm({ values }: { values: CompanyValues }) {
  return (
    <Section id="company" title="Company and contact details" intro="Shown across the website, in emails and on the WhatsApp button. Leave a field empty to hide it; nothing is shown in its place." action={saveCompany}>
      {(state) => (
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label="Company name" name="name" defaultValue={values.name} required error={state.errors?.name} />
          <TextField label="Tagline" name="tagline" defaultValue={values.tagline} error={state.errors?.tagline} />
          <TextField label="Phone number" name="phone" type="tel" defaultValue={values.phone} placeholder="+255 …" autoComplete="off" error={state.errors?.phone} />
          <TextField label="WhatsApp number" name="whatsapp" inputMode="numeric" defaultValue={values.whatsapp} placeholder="2557…" hint="Country code first, digits only." autoComplete="off" error={state.errors?.whatsapp} />
          <TextField label="Email address" name="email" type="email" defaultValue={values.email} hint="General questions. Shown on the website." autoComplete="off" error={state.errors?.email} />
          <TextField label="Booking email" name="bookingEmail" type="email" defaultValue={values.bookingEmail} hint="Gets booking, price and trip plan requests." autoComplete="off" error={state.errors?.bookingEmail} />
          <TextField label="Opening hours" name="openingHours" defaultValue={values.openingHours} placeholder="Mon to Sat, 08:00 to 18:00" error={state.errors?.openingHours} />
          <TextField className="sm:col-span-2" label="Office address" name="address" defaultValue={values.address} error={state.errors?.address} />
        </div>
      )}
    </Section>
  );
}

const SOCIALS = [
  ['instagram', 'Instagram'],
  ['facebook', 'Facebook'],
  ['tiktok', 'TikTok'],
  ['youtube', 'YouTube'],
  ['x', 'X (Twitter)'],
  ['tripadvisor', 'Tripadvisor'],
] as const;

export function SocialForm({ values }: { values: Record<(typeof SOCIALS)[number][0], string> }) {
  return (
    <Section id="social" title="Social media links" intro="Paste the full link to each page. Empty ones are left off the website." action={saveSocial}>
      {(state) => (
        <div className="grid gap-4 sm:grid-cols-2">
          {SOCIALS.map(([key, label]) => (
            <TextField key={key} label={label} name={key} type="url" inputMode="url" defaultValue={values[key]} placeholder="https://" error={state.errors?.[key]} />
          ))}
        </div>
      )}
    </Section>
  );
}

export function CommerceForm({ values, currencies }: { values: { defaultCurrency: string; enabledCurrencies: string[] }; currencies: readonly string[] }) {
  return (
    <Section id="currencies" title="Currencies" intro="Prices are entered per currency on each package. Nothing is converted automatically." action={saveCommerce}>
      {() => (
        <div className="grid gap-5 sm:grid-cols-[1fr_14rem]">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-sand">Currencies visitors can choose</legend>
            <div className="flex flex-wrap gap-2">
              {currencies.map((c) => (
                <Check key={c} name="enabledCurrencies" value={c} label={c} defaultChecked={values.enabledCurrencies.includes(c)} />
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="defaultCurrency" className="mb-1.5 block text-sm font-medium text-sand">
              Default currency
            </label>
            <select id="defaultCurrency" name="defaultCurrency" defaultValue={values.defaultCurrency} className="field">
              {currencies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </Section>
  );
}

export function SiteForm({ values, locales }: { values: { enabledLocales: string[]; notifyEmails: string[] }; locales: Array<{ code: string; label: string }> }) {
  return (
    <Section id="site" title="Languages and notifications" intro="Choose the languages shown in the language menu, and any extra people to email when a new request arrives." action={saveSite}>
      {(state) => (
        <div className="grid gap-5">
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-sand">Website languages</legend>
            <div className="flex flex-wrap gap-2">
              {locales.map((l) => (
                <Check key={l.code} name="enabledLocales" value={l.code} label={l.code === 'en' ? `${l.label} (default)` : l.label} defaultChecked={l.code === 'en' || values.enabledLocales.includes(l.code)} locked={l.code === 'en'} />
              ))}
            </div>
          </fieldset>
          <div>
            <label htmlFor="notifyEmails" className="mb-1.5 block text-sm font-medium text-sand">
              Also email these people
            </label>
            <textarea id="notifyEmails" name="notifyEmails" rows={3} defaultValue={values.notifyEmails.join('\n')} className="field" placeholder="one address per line" aria-invalid={state.errors?.notifyEmails ? true : undefined} />
            <p className="mt-1.5 text-sm text-mist/80">Up to 10 addresses, one per line.</p>
          </div>
        </div>
      )}
    </Section>
  );
}
