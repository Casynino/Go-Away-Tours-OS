import { getTranslations } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { Scene } from '@/components/brand/Scene';
import { buttonClass } from '@/components/ui/Button';
import { Footer } from '@/components/site/Footer';
import { Header } from '@/components/site/Header';
import { TabBar } from '@/components/site/TabBar';
import { ROUTES, type NavKey } from '@/components/site/nav';

// Where a lost visitor most likely wants to go next.
const ONWARD = ['tours', 'destinations', 'plan', 'contact'] as const satisfies readonly NavKey[];

/**
 * "Not found" for anything under a language. It sits outside the (site) layout, so it brings the header,
 * the phone tab bar and the footer itself: a wrong address should never be a dead end.
 */
export default async function NotFound() {
  const [t, nav] = await Promise.all([getTranslations('notfound'), getTranslations('nav')]);
  const hint = (key: (typeof ONWARD)[number]) => (key === 'plan' ? null : nav(`hints.${key}`));

  return (
    <>
      <Header />
      <div className="pb-tabbar md:pb-0">
        <main id="content" className="relative">
          <Scene />
          {/* Dusk drawn a little darker, so the words stay readable where they cross the mountain's snow. */}
          <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-night/50" />
          <div className="mx-auto grid min-h-[max(84dvh,36rem)] max-w-7xl items-end gap-x-12 gap-y-10 px-safe pb-14 pt-32 lg:grid-cols-12 lg:px-10 lg:pb-24 lg:pt-44">
            <div className="lg:col-span-6">
              <p className="rise-in font-display text-[clamp(5rem,15vw,11rem)] leading-[0.8] text-sun" aria-hidden="true">
                404
              </p>
              <h1 className="rise-in mt-6 max-w-[14ch] text-[clamp(2.2rem,5.4vw,4rem)] leading-[1.02] text-paper" style={{ animationDelay: '80ms' }}>
                {t('title')}
              </h1>
              <p className="rise-in mt-4 max-w-md text-[1.0625rem] leading-relaxed text-sand/90" style={{ animationDelay: '160ms' }}>
                {t('body')}
              </p>
              <Link href="/" className={buttonClass('primary', 'md', 'rise-in mt-7')} style={{ animationDelay: '240ms' }}>
                {t('home')}
              </Link>
            </div>

            <nav aria-label={nav('sheetLabel')} className="rise-in lg:col-span-5 lg:col-start-8" style={{ animationDelay: '320ms' }}>
              <ul className="panel overflow-hidden">
                {ONWARD.map((key) => (
                  <li key={key} className="border-b hairline last:border-b-0">
                    <Link href={ROUTES[key]} className="group/row flex min-h-16 items-center justify-between gap-5 px-4 py-3 text-paper sm:px-5">
                      <span>
                        <span className="block font-display text-[1.45rem] leading-tight">{nav(key)}</span>
                        {hint(key) && <span className="mt-0.5 block text-[0.95rem] leading-snug text-mist">{hint(key)}</span>}
                      </span>
                      <ArrowRight aria-hidden className="size-5 shrink-0 text-sun transition-transform duration-300 group-hover/row:translate-x-1" strokeWidth={1.5} />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </main>
        <Footer />
      </div>
      <TabBar />
    </>
  );
}
