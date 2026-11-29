import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AccountShell } from '@/components/account/AccountShell';
import { ResetFields } from '@/components/account/AccountForms';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<{ token?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'account' });
  return buildMetadata({ locale, path: '/account/reset', title: t('meta.reset'), description: t('intro.reset'), noindex: true });
}

export default async function Page({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations('account');
  const token = String((await searchParams).token ?? '').slice(0, 100);

  return (
    <AccountShell
      title={t('meta.reset')}
      intro={t('intro.reset')}
      footer={
        <>
          <Link href="/account/login" className="inline-flex min-h-10 items-center text-paper underline decoration-paper/35 underline-offset-4 hover:decoration-sun">{t('link.login')}</Link>
          <Link href="/account/forgot" className="inline-flex min-h-10 items-center text-paper underline decoration-paper/35 underline-offset-4 hover:decoration-sun">{t('link.forgot')}</Link>
        </>
      }
    >
      <ResetFields token={token} />
    </AccountShell>
  );
}
