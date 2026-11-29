import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

// Language routing for the public site. Staff pages (/admin) and API routes are not localized;
// their access checks run on the server inside each page and action.
export default createMiddleware(routing);

export const config = {
  matcher: ['/((?!api|admin|_next|_vercel|.*\\..*).*)'],
};
