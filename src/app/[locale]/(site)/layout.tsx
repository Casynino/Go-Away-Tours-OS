import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { NewsletterForm } from '@/components/home/NewsletterForm';
import { Footer } from '@/components/site/Footer';
import { Header } from '@/components/site/Header';
import { LivingBackdrop } from '@/components/site/LivingBackdrop';
import { WhatsAppButton } from '@/components/site/WhatsAppButton';

type Props = { children: React.ReactNode; params: Promise<{ locale: string }> };

export default async function SiteLayout({ children, params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations('common');

  return (
    <>
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[90] focus:rounded-full focus:bg-sun focus:px-5 focus:py-2.5 focus:font-semibold focus:text-night"
      >
        {t('skipToContent')}
      </a>
      {/* One living landscape behind every public page. Sections lie over it as sheets and windows. */}
      <LivingBackdrop />
      <Header />
      <main id="content" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer>
        <NewsletterForm />
      </Footer>
      <WhatsAppButton />
    </>
  );
}
