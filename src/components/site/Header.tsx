import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/components/brand/Logo';
import { PHOTOS } from '@/lib/media';
import { getSettings } from '@/lib/settings';
import { ButtonLink } from './ButtonLink';
import { HeaderFrame } from './HeaderFrame';
import { MoreMenu, NavLink, type MoreGroup } from './HeaderNav';
import { LocaleSwitcher } from './LocaleSwitcher';
import { MORE_GROUPS, PRIMARY_NAV, ROUTES } from './nav';

/**
 * Site header. Fixed, so every page should open with a hero (or its own top padding) underneath it.
 * Phones get the logo and the language control here; the rest of the navigation is the bottom tab bar.
 */
export async function Header() {
  const [t, settings] = await Promise.all([getTranslations('nav'), getSettings()]);
  const photo = PHOTOS['dhow-sunset'];

  const groups: MoreGroup[] = MORE_GROUPS.map((group) => ({
    title: t(`groups.${group.id}`),
    items: [
      ...group.items.map((key) => ({ href: ROUTES[key], label: t(key), hint: t(`hints.${key}`) })),
      // Destinations leaves the bar on iPad portrait, so it is listed here at that width.
      ...(group.id === 'trips'
        ? [{ href: ROUTES.destinations, label: t('destinations'), hint: t('hints.destinations'), hideFromLg: true }]
        : []),
    ],
  }));

  return (
    <HeaderFrame>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-safe md:h-[4.75rem] md:gap-3 lg:gap-6 lg:px-10">
        <Link href="/" aria-label={t('homeLink')} className="shrink-0 rounded-[6px]">
          <Logo className="h-11 w-auto md:h-[3.25rem]" priority />
        </Link>

        <nav aria-label={t('primaryLabel')} className="hidden min-w-0 flex-1 justify-center md:flex">
          <ul className="flex items-center lg:gap-1">
            {PRIMARY_NAV.map((key) => (
              <li key={key} className={key === 'destinations' ? 'hidden lg:block' : undefined}>
                <NavLink href={ROUTES[key]} label={t(key)} />
              </li>
            ))}
            <li>
              <MoreMenu label={t('more')} groups={groups} note={t('moreNote')} photo={{ src: photo.src, alt: photo.alt }} />
            </li>
          </ul>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0 md:gap-2 lg:gap-3">
          <LocaleSwitcher enabled={settings.site.enabledLocales} />
          <ButtonLink href={ROUTES.plan} size="sm" className="max-md:hidden md:min-h-11 lg:px-5 lg:text-[0.95rem]">
            {t('plan')}
          </ButtonLink>
        </div>
      </div>
    </HeaderFrame>
  );
}
