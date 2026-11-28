import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { LOCALE_LABELS } from '@/lib/locales';
import { Logo } from '@/components/brand/Logo';
import { Scene } from '@/components/brand/Scene';

// Holding page for Phase 1. The full home page replaces this in Phase 2.
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <main className="relative flex min-h-dvh flex-col px-safe pt-safe pb-safe">
      <Scene />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between py-5">
        <Logo className="h-14 w-auto sm:h-16" priority />
        <nav aria-label={t('Common.language')} className="flex gap-1 text-sm">
          {routing.locales.map((code) => (
            <Link
              key={code}
              href="/"
              locale={code}
              aria-current={code === locale ? 'true' : undefined}
              className="rounded-md px-2.5 py-1.5 font-semibold uppercase tracking-wide text-mist hover:text-paper aria-[current]:bg-white/10 aria-[current]:text-paper"
              title={LOCALE_LABELS[code]}
            >
              {code}
            </Link>
          ))}
        </nav>
      </header>

      <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center pb-[28vh] pt-10">
        <p className="eyebrow rise-in">{t('Home.eyebrow')}</p>
        <h1 className="rise-in mt-4 max-w-3xl text-[clamp(2.4rem,7vw,5rem)] leading-[1.02] text-paper [animation-delay:80ms]">
          {t('Home.heading')}
        </h1>
        <p className="rise-in mt-5 max-w-xl text-lg text-sand/90 [animation-delay:160ms]">{t('Home.body')}</p>
        <p className="rise-in mt-6 font-script text-2xl text-sun [animation-delay:240ms]">{t('Home.soon')}</p>
      </section>
    </main>
  );
}
