import type { Metadata } from 'next';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { requireStaff } from '@/lib/auth';
import { LOCALE_LABELS } from '@/lib/locales';
import { CURRENCIES, emailIsConfigured, getSettings, SITE_LOCALES } from '@/lib/settings';
import { CommerceForm, CompanyForm, SiteForm, SocialForm } from './SettingsForms';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  await requireStaff('settings.manage');
  const settings = await getSettings();
  const emailReady = emailIsConfigured();
  const EmailIcon = emailReady ? CircleCheck : CircleAlert;

  return (
    <>
      <PageHeader eyebrow="Settings" title="Website settings" intro="Company details are kept in one place and used everywhere on the site." />
      <div className="grid gap-6">
        <CompanyForm values={settings.company} />
        <SocialForm values={settings.social} />
        <CommerceForm values={settings.commerce} currencies={CURRENCIES} />
        <SiteForm values={settings.site} locales={SITE_LOCALES.map((code) => ({ code, label: LOCALE_LABELS[code] }))} />

        <section className="panel p-5 sm:p-7" aria-labelledby="email-title">
          <h2 id="email-title" className="text-2xl text-paper">
            Email service
          </h2>
          <p className={`mt-3 flex items-start gap-2 text-[0.95rem] ${emailReady ? 'text-[#9fe0c0]' : 'text-sun'}`}>
            <EmailIcon className="mt-0.5 size-5 shrink-0" aria-hidden />
            {emailReady ? 'Connected. Confirmation and notification emails are being sent.' : 'Not connected yet. The website works normally; emails are recorded but not sent.'}
          </p>
          <p className="mt-2 max-w-2xl text-sm text-mist">
            The email service is connected by the developer through secure server settings (RESEND_API_KEY and EMAIL_FROM), not from this page.
          </p>
        </section>
      </div>
    </>
  );
}
