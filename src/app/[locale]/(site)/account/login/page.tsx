import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { AccountShell } from '@/components/account/AccountShell';
import { LoginFields } from '@/components/account/AccountForms';
import { HowToVideo } from '@/components/site/HowToVideo';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'account' });
  return buildMetadata({ locale, path: '/account/login', title: t('meta.login'), description: t('intro.login'), noindex: true });
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations('account');

  return (
    <AccountShell
      title={t('meta.login')}
      intro={t('intro.login')}
      footer={
        <>
          <Link href="/account/register" className="inline-flex min-h-10 items-center text-paper underline decoration-paper/35 underline-offset-4 hover:decoration-sun">{t('link.register')}</Link>
          <Link href="/account/forgot" className="inline-flex min-h-10 items-center text-paper underline decoration-paper/35 underline-offset-4 hover:decoration-sun">{t('link.forgot')}</Link>
          <HowToVideo label={t('video.watch')} title={t('video.title')} closeLabel={t('video.close')} className="basis-full" />
        </>
      }
    >
      <LoginFields />
    </AccountShell>
  );
}
