import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Scene } from '@/components/brand/Scene';
import { buttonClass } from '@/components/ui/Button';

export default async function NotFound() {
  const t = await getTranslations('notfound');
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-safe text-center">
      <Scene />
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-4xl text-paper sm:text-5xl">{t('title')}</h1>
      <p className="mt-3 text-sand/90">{t('body')}</p>
      <Link href="/" className={buttonClass('primary', 'md', 'mt-7')}>
        {t('home')}
      </Link>
    </main>
  );
}
