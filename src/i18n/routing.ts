import { defineRouting } from 'next-intl/routing';

// To add a language: add its code here, add messages/<code>.json, and add its label in src/lib/locales.ts.
export const routing = defineRouting({
  locales: ['en', 'fr', 'de', 'es'],
  defaultLocale: 'en',
  // English lives at "/", the others at "/fr", "/de", "/es".
  localePrefix: 'as-needed',
  // The URL alone decides the language, so pages cache well and share cleanly.
  localeDetection: false,
  localeCookie: false,
  // hreflang links are written in page metadata and the sitemap.
  alternateLinks: false,
});

export type AppLocale = (typeof routing.locales)[number];
