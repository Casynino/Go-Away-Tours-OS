import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { Footer } from '@/components/site/Footer';
import { Header } from '@/components/site/Header';
import { TabBar } from '@/components/site/TabBar';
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
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[10px] focus:bg-sun focus:px-4 focus:py-2.5 focus:font-semibold focus:text-night"
      >
        {t('skipToContent')}
      </a>
      <Header />
      {/* Room for the phone tab bar goes after the footer, so it never leaves a gap between page and footer. */}
      <div className="pb-tabbar md:pb-0">
        <main id="content" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <Footer />
      </div>
      <TabBar />
      <WhatsAppButton />
    </>
  );
}
