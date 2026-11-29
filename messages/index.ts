// Message namespaces. One JSON file per namespace per language: messages/<locale>/<namespace>.json.
// To add a namespace: add its name here, import its English file below, and create the file in every language folder.
import meta from './en/meta.json';
import common from './en/common.json';
import nav from './en/nav.json';
import footer from './en/footer.json';
import home from './en/home.json';
import about from './en/about.json';
import services from './en/services.json';
import packages from './en/packages.json';
import destinations from './en/destinations.json';
import guides from './en/guides.json';
import faq from './en/faq.json';
import testimonials from './en/testimonials.json';
import contact from './en/contact.json';
import planner from './en/planner.json';
import booking from './en/booking.json';
import forms from './en/forms.json';
import notfound from './en/notfound.json';
import account from './en/account.json';
import how from './en/how.json';

export const NAMESPACES = ['meta', 'common', 'nav', 'footer', 'home', 'about', 'services', 'packages', 'destinations', 'guides', 'faq', 'testimonials', 'contact', 'planner', 'booking', 'forms', 'notfound', 'account', 'how'] as const;

// English is the source of truth for message keys.
export const enMessages = { meta, common, nav, footer, home, about, services, packages, destinations, guides, faq, testimonials, contact, planner, booking, forms, notfound, account, how };
export type Messages = typeof enMessages;
