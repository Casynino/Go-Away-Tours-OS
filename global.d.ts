import type messages from './messages/en.json';
import type { routing } from './src/i18n/routing';

// Type-checked translation keys and locales across the app.
declare module 'next-intl' {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
  }
}
