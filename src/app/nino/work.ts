// The maker's work, shown on /nino. Taken from the owner's own portfolio list and updated on 29 Nov 2026 to what
// answers online. Pictures: public/media/work/<key>.webp (each site's home page, 800x500); the first six also have
// <key>-view<n>.webp pictures that take turns. A project without a picture gets a drawn cover in its colour.

export const FIELDS = { systems: 'Systems', cargo: 'Cargo & trade', sites: 'Websites', shops: 'Stores', apps: 'Apps' } as const;
export type Field = keyof typeof FIELDS;
export type Icon = 'hotel' | 'school' | 'parents' | 'cart' | 'boxes' | 'phone' | 'palette' | 'wallet' | 'battery' | 'truck';

export type Project = {
  key: string;
  name: string;
  kind: string;
  /** One short line. */
  line: string;
  field: Field;
  tags: [string, string];
  /** The project's own colour: its glow and its labels. */
  accent: string;
  status: 'live' | 'offline' | 'private' | 'code';
  /** Where to open it: the site when live, the code when it can be read. */
  url?: string;
  views?: number;
  icon?: Icon;
};

export const PROJECTS: Project[] = [
  { key: 'zelab', name: 'ZELab', kind: 'Stock & commission system', line: 'Every box that leaves, and the money still owed on it.', field: 'systems', tags: ['Stock', 'Commission'], accent: '#ff4d3d', status: 'live', url: 'https://www.zelab.site', views: 1 },
  { key: 'target', name: 'Target Express', kind: 'Air cargo · China → Tanzania', line: 'Air cargo from China, followed to collection.', field: 'cargo', tags: ['Tracking', 'Bookings'], accent: '#4ea8ff', status: 'live', url: 'https://targetexpressaircargo.com', views: 3 },
  { key: 'swiftcargo', name: 'Swift Cargo', kind: 'Sea freight · China → Tanzania', line: 'Sea freight with tracking and a price calculator.', field: 'cargo', tags: ['Tracking', 'Pricing'], accent: '#5ce6ff', status: 'live', url: 'https://www.swiftcargotz.com', views: 2 },
  { key: 'superdrive', name: 'Super Drive Oil', kind: 'Oil distribution system', line: 'Sales, warehouse, cash and credit in one place.', field: 'systems', tags: ['Point of sale', 'Credit'], accent: '#ffb020', status: 'live', url: 'https://super-drive-os.vercel.app', views: 1 },
  { key: 'goaway', name: 'Go Away Tours', kind: 'Tourism & booking system', line: 'Tours in four languages, with bookings and a dashboard.', field: 'systems', tags: ['Bookings', 'Dashboard'], accent: '#e8a23c', status: 'live', url: 'https://go-away-tours.vercel.app', views: 3 },
  { key: 'jadel', name: 'JADEL', kind: 'Football academy & shop', line: 'A football academy and its sportswear shop.', field: 'sites', tags: ['Academy', 'Shop'], accent: '#ffd23f', status: 'live', url: 'https://jadel-os.vercel.app', views: 1 },
  { key: 'aitransit', name: 'AiTransit Cargo', kind: 'Air cargo · China → Zambia', line: 'Air cargo to Lusaka with duty included.', field: 'cargo', tags: ['Cargo', 'Payments'], accent: '#35d0a5', status: 'live', url: 'https://ai-transit-rouge.vercel.app' },
  { key: 'bluewave', name: 'BlueWave Cargo', kind: 'Sourcing & cargo', line: 'Source in China and ship it home.', field: 'cargo', tags: ['Sourcing', 'Shipping'], accent: '#ff5a76', status: 'live', url: 'https://bluewave-cargo.vercel.app' },
  { key: 'eatradelink', name: 'EA Trade Link', kind: 'Education & business', line: 'Study, trade and factory visits with China.', field: 'cargo', tags: ['Platform', 'Accounts'], accent: '#e6b84c', status: 'live', url: 'https://eatradelink.com' },
  { key: 'haodeals', name: 'Hǎodeals', kind: 'Online store', line: 'Limited deals, in stock and delivered fast.', field: 'shops', tags: ['Store', 'Checkout'], accent: '#f2a93b', status: 'live', url: 'https://www.haodealtz.com' },
  { key: 'ecosphere', name: 'Ecosphere', kind: 'Environmental consultancy', line: 'A consultancy for a healthier environment.', field: 'sites', tags: ['Company site', 'Services'], accent: '#7ddc6f', status: 'live', url: 'https://www.ecospheresolutionstz.com' },
  { key: 'hagroup', name: 'HA GROUP', kind: 'Engineering company', line: 'Electrical engineering projects across Africa.', field: 'sites', tags: ['Company site', 'Engineering'], accent: '#ff9d2e', status: 'live', url: 'https://hag-mancom.vercel.app' },
  { key: 'kotes', name: 'KOTES', kind: 'ICT infrastructure', line: 'Fibre networks and systems integration.', field: 'sites', tags: ['Company site', 'ICT'], accent: '#3f8cff', status: 'live', url: 'https://kotes.vercel.app' },
  { key: 'ora', name: 'ORA Pads', kind: 'Impact brand & operations', line: 'A period-dignity brand and its stock system.', field: 'shops', tags: ['Brand', 'Stock'], accent: '#ff6fae', status: 'live', url: 'https://www.ora.co.tz' },
  { key: 'reckless', name: 'Reckless Lab', kind: 'Fashion label & store', line: 'A fashion label that breaks the rules.', field: 'shops', tags: ['Brand', 'Store'], accent: '#e9e4dc', status: 'live', url: 'https://www.recklesslab.shop' },
  { key: 'vegas', name: 'Vegas Luxury Hotel', kind: 'Hotel system', line: 'Booking, restaurant, finance and daily reports.', field: 'systems', tags: ['Hotel', 'Reports'], accent: '#d8b26e', status: 'offline', icon: 'hotel' },
  { key: 'stanne', name: 'St Anne Marie OS', kind: 'School system', line: 'Students, payments, marks and attendance.', field: 'systems', tags: ['School', 'Reports'], accent: '#5fd38d', status: 'private', icon: 'school' },
  { key: 'ipate', name: 'IPATE', kind: 'School app', line: 'Parents follow their children’s school life.', field: 'apps', tags: ['Mobile', 'Education'], accent: '#8b9bff', status: 'private', icon: 'parents' },
  { key: 'orastore', name: 'Ora Pads TZ store', kind: 'E-commerce & inventory', line: 'Retail and wholesale shop with a dashboard.', field: 'shops', tags: ['Store', 'Inventory'], accent: '#ff7ab6', status: 'private', icon: 'cart' },
  { key: 'civlily', name: 'Civlily', kind: 'Stock management', line: 'Stock management with its own sign-in.', field: 'systems', tags: ['Stock', 'Web app'], accent: '#b18cff', status: 'private', icon: 'boxes' },
  { key: 'inino', name: 'Inino', kind: 'Mobile app', line: 'An app for an Apple devices supplier.', field: 'apps', tags: ['Flutter', 'Laravel'], accent: '#9fc5ff', status: 'private', icon: 'phone' },
  { key: 'nexlume', name: 'Nexlume', kind: 'Studio website', line: 'A studio for web, graphics and UX work.', field: 'sites', tags: ['Web', 'Design'], accent: '#ff8f5a', status: 'private', icon: 'palette' },
  { key: 'budgeta', name: 'Budgeta', kind: 'Finance app', line: 'Income, budgets, savings and debts together.', field: 'apps', tags: ['Finance', 'App'], accent: '#4fe0b0', status: 'code', url: 'https://github.com/Casynino/Budgeta-App', icon: 'wallet' },
  { key: 'popote', name: 'Power Popote', kind: 'Powerbank rental', line: 'Scan to rent a powerbank, pay by mobile money.', field: 'apps', tags: ['QR', 'Payments'], accent: '#ffe14d', status: 'code', url: 'https://github.com/Casynino/PowerPopote', icon: 'battery' },
  { key: 'obtc', name: 'OBTC', kind: 'Procurement & logistics', line: 'Procurement and shipping from China to Africa.', field: 'cargo', tags: ['Logistics', 'Website'], accent: '#58c4ff', status: 'code', url: 'https://github.com/Casynino/OBTC-site', icon: 'truck' },
];

export const LIVE_COUNT = PROJECTS.filter((p) => p.status === 'live').length;

/** The one line under the title; the words in `key` are lit. */
export const MOTTO = { lead: 'I build systems', key: 'businesses run on.' };

/** The one title shown under the name. */
export const TITLE = 'Systems Engineer';

export const ROLES = [
  { title: 'Systems engineer', line: 'I map how the work runs, then build the data, the rules and the screens.' },
  { title: 'Business developer', line: 'I shape the idea so it earns and grows.' },
  { title: 'Product designer', line: 'I make it clear and easy on any phone.' },
];

export const STEPS = [
  { title: 'Understand', line: 'You explain the business. I map it.' },
  { title: 'Design', line: 'You see the screens before they are built.' },
  { title: 'Build', line: 'You try it piece by piece.' },
  { title: 'Launch', line: 'Your team uses it, and we improve it.' },
];

/** What the projects here are built with. */
export const STACK = [
  { area: 'Web', tools: ['Next.js', 'React', 'TypeScript', 'Tailwind CSS'] },
  { area: 'Mobile', tools: ['React Native', 'Flutter', 'Swift'] },
  { area: 'Backend', tools: ['Node.js', 'Prisma', 'Laravel'] },
  { area: 'Data', tools: ['PostgreSQL', 'Neon', 'Supabase', 'Firebase', 'MongoDB'] },
  { area: 'Connect', tools: ['Mobile money', 'Stripe', 'Google Maps', 'WhatsApp', 'AI'] },
  { area: 'Cloud', tools: ['Vercel', 'GitHub'] },
];

/** The contact details the maker publishes on their own portfolio. */
export const CONTACT = {
  email: 'casmiry21@icloud.com',
  whatsapp: [
    { place: 'Tanzania', shown: '+255 752 828 082', digits: '255752828082' },
    { place: 'China', shown: '+86 155 2761 0603', digits: '8615527610603' },
  ],
} as const;
