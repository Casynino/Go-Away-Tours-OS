// The maker's work, shown on /nino. Taken from the owner's own portfolio list and updated on 29 Nov 2026 to what
// answers online. Pictures: public/media/work/<key>.webp (each site's home page, 800x500).

export const FIELDS = { systems: 'Business systems', cargo: 'Cargo & trade', sites: 'Websites', shops: 'Stores & brands' } as const;
export type Field = keyof typeof FIELDS;

export type LiveSite = { key: string; name: string; kind: string; url: string; about: string; field: Field };

/** The six shown large, with more pictures (public/media/work/<key>-view<n>.webp) and what is inside each. */
export const FEATURED: Array<{ key: string; views: number; headline: string; inside: string[] }> = [
  { key: 'zelab', views: 1, headline: 'Every box accounted for.', inside: ['Stock out to sales reps, and returns', 'Settlements and money still owed', 'Commission for each rep', 'Reports for the owner'] },
  { key: 'superdrive', views: 1, headline: 'Sales, stock and credit in one place.', inside: ['Counter sales and pickup notes', 'Warehouse stock', 'Cash and daily closing', 'Credit, recorded against a person'] },
  { key: 'target', views: 3, headline: 'Cargo you can follow from China.', inside: ['Booking air cargo', 'Tracking to collection', 'Next flights and rates', 'Buying in China for customers'] },
  { key: 'swiftcargo', views: 2, headline: 'Sea freight, measured and priced.', inside: ['Loose cargo and full containers', 'Shipment tracking', 'CBM calculator and prices', 'Sailing schedule'] },
  { key: 'jadel', views: 1, headline: 'An academy and its shop, together.', inside: ['Academy programmes', 'Player registration', 'Sportswear shop', 'Trophies and news'] },
  { key: 'goaway', views: 3, headline: 'From a first message to a booked trip.', inside: ['Website in four languages', 'Trip planner and quotations', 'Bookings and payments', 'Staff dashboard with roles'] },
];

export const LIVE: LiveSite[] = [
  { key: 'goaway', name: 'Go Away Tours & Travel', kind: 'Tourism website & booking system', url: 'https://go-away-tours.vercel.app',
    about: 'A Moshi tour operator in four languages: trip planning, quotations, bookings, payments and a staff dashboard.', field: 'systems' },
  { key: 'zelab', name: 'ZELab', kind: 'Stock, settlement & commission system', url: 'https://www.zelab.site',
    about: 'Every box that leaves is on the system: who took it, what came back, what is still owed and what each rep has earned.', field: 'systems' },
  { key: 'superdrive', name: 'Super Drive Oil', kind: 'Oil distribution · sales, stock & credit', url: 'https://super-drive-os.vercel.app',
    about: 'Counter sales, the warehouse and pickup notes, cash and daily closing, and credit, each recorded against the person who made it.', field: 'systems' },
  { key: 'jadel', name: 'JADEL', kind: 'Football academy · website & shop', url: 'https://jadel-os.vercel.app',
    about: 'The website of a football academy for young players, with its programmes, registration and sportswear shop.', field: 'sites' },
  { key: 'target', name: 'Target Express Air Cargo', kind: 'Air cargo · China → Tanzania', url: 'https://targetexpressaircargo.com',
    about: 'Air freight from Guangzhou and Hong Kong to Dar es Salaam, followed from the China warehouse to collection.', field: 'cargo' },
  { key: 'swiftcargo', name: 'Swift Cargo', kind: 'Sea freight · China → Tanzania', url: 'https://www.swiftcargotz.com',
    about: 'Loose cargo and full containers from Guangzhou to Dar es Salaam: track a shipment, work out the CBM and see the price.', field: 'cargo' },
  { key: 'aitransit', name: 'AiTransit Cargo', kind: 'Air cargo · China → Zambia', url: 'https://ai-transit-rouge.vercel.app',
    about: 'Air cargo to Lusaka with duty included, supplier payments in RMB and money exchange.', field: 'cargo' },
  { key: 'bluewave', name: 'BlueWave Cargo', kind: 'Sourcing & cargo · China → Tanzania', url: 'https://bluewave-cargo.vercel.app',
    about: 'Explore China’s markets and factories, source products, plan a business visit and ship home from the Foshan warehouse.', field: 'cargo' },
  { key: 'eatradelink', name: 'EA Trade Link SIS', kind: 'Education & business · China ↔ Tanzania', url: 'https://eatradelink.com',
    about: 'Scholarships, visas, sourcing, factory visits and currency exchange on one platform.', field: 'cargo' },
  { key: 'haodeals', name: 'Hǎodeals', kind: 'Online store', url: 'https://www.haodealtz.com',
    about: 'Limited deals, in stock and delivered fast: browse by category, shop and check out.', field: 'shops' },
  { key: 'ecosphere', name: 'Ecosphere Solutions', kind: 'Environmental consultancy', url: 'https://www.ecospheresolutionstz.com',
    about: 'An environmental consultancy in Tanzania: its services, sectors, projects and leadership.', field: 'sites' },
  { key: 'hagroup', name: 'HA GROUP', kind: 'Engineering company', url: 'https://hag-mancom.vercel.app',
    about: 'Turnkey electrical and electro-mechanical projects for mining, manufacturing and commercial clients across Africa.', field: 'sites' },
  { key: 'kotes', name: 'KOTES (T) Limited', kind: 'ICT infrastructure', url: 'https://kotes.vercel.app',
    about: 'Fibre networks, systems integration and managed support for government and enterprise in Tanzania.', field: 'sites' },
  { key: 'ora', name: 'ORA Pads', kind: 'Social-impact brand & operations', url: 'https://www.ora.co.tz',
    about: 'Menstrual health, education and period dignity across Tanzania, with the system behind its stock and sales.', field: 'shops' },
  { key: 'reckless', name: 'Reckless Lab', kind: 'Fashion label & store', url: 'https://www.recklesslab.shop',
    about: 'A laboratory where fashion rules are broken to make something alive.', field: 'shops' },
];

export type OtherWork = { name: string; kind: string; about: string; /** Shown instead of a link. */ note?: string; code?: string };

export const MORE_WORK: OtherWork[] = [
  { name: 'Vegas Luxury Hotel', kind: 'Hotel website & operations system', note: 'Offline for now',
    about: 'Website, online booking and mobile-money payments, with the staff system behind it: reception, restaurant, finance, stock and reports.' },
  { name: 'St Anne Marie Schools OS', kind: 'School management system', note: 'Private project', about: 'Students, payments, marks, attendance and reports for the day-to-day running of a school.' },
  { name: 'IPATE', kind: 'School app', note: 'Private project', about: 'Parents follow their children’s progress, attendance, homework and notices, and meet teachers.' },
  { name: 'Ora Pads TZ store', kind: 'E-commerce & inventory', note: 'Private project', about: 'Retail and wholesale buying, checkout and order tracking, with an admin dashboard.' },
  { name: 'Civlily', kind: 'Stock management', note: 'Private project', about: 'A stock management web app with its own API and sign-in.' },
  { name: 'Inino', kind: 'Mobile app', note: 'Private project', about: 'A mobile app for an Apple devices supplier, with its own back end.' },
  { name: 'Nexlume', kind: 'Studio website', note: 'Private project', about: 'A studio site for web development, graphics and UX design work.' },
  { name: 'Budgeta', kind: 'Personal & business finance', code: 'https://github.com/Casynino/Budgeta-App', about: 'Income, expenses, budgets, savings and debts in one place, with a financial health score.' },
  { name: 'Power Popote', kind: 'Powerbank rental platform', code: 'https://github.com/Casynino/PowerPopote', about: 'Rent and return by scanning a QR code, with mobile-money payments, automatic fees and an admin dashboard.' },
  { name: 'OBTC', kind: 'Procurement & logistics', code: 'https://github.com/Casynino/OBTC-site', about: 'End-to-end sourcing, procurement and shipping for businesses in Africa.' },
];

export const TYPED = ['stock systems', 'cargo tracking', 'booking platforms', 'online stores', 'school systems', 'company websites'];

export const ABOUT = 'I start with the business, not the screen: who does what, where the stock goes, where the money goes. Then I design the system around that, and build it until people can do their work on it.';

export const STRENGTHS = [
  { title: 'Systems thinking', text: 'I sit with how the work really happens and write down the people, the steps, the money and the rules before anything is drawn.', skills: ['Systems analysis', 'Business strategy'] },
  { title: 'Design', text: 'I design interfaces that are clear on a phone first, so staff and customers understand them without training.', skills: ['UI/UX design', 'Graphic design'] },
  { title: 'Engineering', text: 'I build the product myself, from the database to the screen, then put it online and keep improving it.', skills: ['Web platforms', 'iOS & Android apps'] },
];

export const WHY = 'A beautiful screen that does not match the way people work gets left unused. When a system follows the real flow of stock and money, the team uses it every day and the owner can trust the numbers.';

export const STEPS = [
  { title: 'Listen and map', text: 'You explain the business. I map who does what, what must be recorded and where things go wrong today.' },
  { title: 'Design', text: 'You see the screens and the flow before the heavy work starts, and we adjust them together.' },
  { title: 'Build', text: 'I build it in pieces you can open and try, with roles and checks so each person sees only their own work.' },
  { title: 'Launch and improve', text: 'It goes online, your team starts using it, and we refine it from what they actually meet.' },
];

export const SKILLS = [
  { group: 'Product', items: ['Web platforms', 'iOS & Android apps', 'Admin dashboards'] },
  { group: 'Connections', items: ['Online payments', 'API integrations', 'Maps & location', 'AI integration'] },
  { group: 'Foundations', items: ['Cloud & databases', 'Systems analysis', 'UI/UX design'] },
];

export const BUILT_WITH = [
  ['Mobile', 'React Native · Flutter · Swift'],
  ['Web', 'Next.js · React · TypeScript'],
  ['Backend & data', 'Node.js · PostgreSQL · Supabase · Firebase'],
  ['Payments & maps', 'Stripe · Mobile money · Google Maps'],
] as const;

/** The contact details the maker publishes on their own portfolio. */
export const CONTACT = {
  email: 'casmiry21@icloud.com',
  whatsapp: [
    { place: 'Tanzania', shown: '+255 752 828 082', digits: '255752828082' },
    { place: 'China', shown: '+86 155 2761 0603', digits: '8615527610603' },
  ],
} as const;
