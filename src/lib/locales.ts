import { routing, type AppLocale } from '@/i18n/routing';

export const LOCALE_LABELS: Record<AppLocale, string> = {
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  es: 'Español',
};

export const ALL_LOCALES = routing.locales;
