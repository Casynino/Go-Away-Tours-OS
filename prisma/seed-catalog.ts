// Starter catalog: tour categories, destinations, packages with day-by-day itineraries, FAQs and travel guides,
// so the site is not empty before the owner starts editing in the admin.
//
//   npm run db:seed:catalog                           everything is created as DRAFT / unpublished
//   SEED_PUBLISH_CATALOG=1 npm run db:seed:catalog    everything is PUBLISHED (local preview)
//   SEED_CHECK_ONLY=1 npm run db:seed:catalog         checks the content below and writes nothing
//
// Safe to run again. Records are matched by slug (FAQs by question). A record that a person has edited
// (its updatedAt no longer equals its createdAt) is never touched; untouched records are refreshed from this file.
// A run without SEED_PUBLISH_CATALOG never unpublishes anything.
//
// On purpose this file contains NO prices, NO testimonials and NO team members: those must be real and are
// entered by the owner. Inclusions, group sizes and itineraries are a sensible starting point to be reviewed.
import { PrismaClient } from '@prisma/client';
import type { AccommodationTier, Difficulty, ServiceLine, TravelStyle } from '@prisma/client';
import { PHOTOS, type PhotoName } from '../src/lib/media';

const db = new PrismaClient();
const PUBLISH = process.env.SEED_PUBLISH_CATALOG === '1';

// ───────────────────────── Shapes ─────────────────────────

type CategorySeed = { slug: string; name: string; serviceLine: ServiceLine; description: string; image?: PhotoName };

type DestinationSeed = {
  slug: string;
  name: string;
  region: string;
  summary: string;
  description: string;
  attractions: string[];
  bestTimeToVisit: string;
  latitude: number;
  longitude: number;
  hero: PhotoName;
  gallery: PhotoName[];
  featured?: boolean;
  seoTitle: string;
  seoDescription: string;
};

type DaySeed = {
  title: string;
  description: string;
  activities: string[];
  locations: string[];
  accommodation?: string;
  meals?: string;
  travelTime?: string;
};

type PackageSeed = {
  slug: string;
  title: string;
  serviceLine: ServiceLine;
  category: string;
  summary: string;
  description: string;
  highlights: string[];
  durationDays: number;
  durationNights: number;
  difficulty?: Difficulty;
  routeName?: string;
  travelStyles: TravelStyle[];
  accommodationTiers: AccommodationTier[];
  minTravelers: number;
  maxTravelers?: number;
  startLocation: string;
  endLocation: string;
  included: string[];
  excluded: string[];
  destinations: string[];
  hero: PhotoName;
  gallery: PhotoName[];
  featured?: boolean;
  seoTitle: string;
  seoDescription: string;
  itinerary: DaySeed[];
};

type FaqSeed = { question: string; answer: string; category: string };

type GuideSeed = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  cover: PhotoName;
  seoTitle: string;
  seoDescription: string;
  body: string;
};

/** Joins paragraphs with a blank line (plain text, no markdown). */
const paragraphs = (...parts: string[]) => parts.join('\n\n');

// ───────────────────────── Categories ─────────────────────────

const CATEGORIES: CategorySeed[] = [
  // Safaris
  { slug: 'budget-safaris', name: 'Budget safaris', serviceLine: 'SAFARI', description: 'Camping and simple lodges, the same parks and the same wildlife, with the comfort kept basic to keep the cost down.' },
  { slug: 'standard-safaris', name: 'Standard safaris', serviceLine: 'SAFARI', description: 'Comfortable lodges and tented camps with private bathrooms, a good fit for most first safaris.' },
  { slug: 'mid-range-safaris', name: 'Mid-range safaris', serviceLine: 'SAFARI', description: 'Well-placed lodges and camps with more space, better views and shorter drives to the wildlife.' },
  { slug: 'luxury-safaris', name: 'Luxury safaris', serviceLine: 'SAFARI', description: 'Small, high-end camps and lodges in the best locations, with a slower pace and more time in the bush.' },
  { slug: 'private-safaris', name: 'Private safaris', serviceLine: 'SAFARI', description: 'Your own vehicle and guide, your own dates, and a route planned around what you want to see.' },
  { slug: 'group-joining-safaris', name: 'Group joining safaris', serviceLine: 'SAFARI', description: 'Share a vehicle and the cost with other travellers on a set route.', image: 'safari-vehicle-road' },
  { slug: 'fly-in-safaris', name: 'Fly-in safaris', serviceLine: 'SAFARI', description: 'Light-aircraft flights to a bush airstrip instead of the long road, so more of your time is spent on game drives.' },
  { slug: 'great-migration-safaris', name: 'Great Migration safaris', serviceLine: 'SAFARI', description: 'Routes planned around where the wildebeest and zebra herds are expected in the month you travel.', image: 'wildebeest-crossing' },
  { slug: 'photographic-safaris', name: 'Photographic safaris', serviceLine: 'SAFARI', description: 'Longer hours in the field, early starts for the light, and room in the vehicle to work with a camera.' },
  { slug: 'family-safaris', name: 'Family safaris', serviceLine: 'SAFARI', description: 'Shorter drives, flexible days and places to stay that welcome children.', image: 'giraffe-golden' },
  { slug: 'honeymoon-safaris', name: 'Honeymoon safaris', serviceLine: 'SAFARI', description: 'Quiet camps, private game drives and time to yourselves, often finished with a few days on the coast.' },
  // Kilimanjaro routes
  { slug: 'lemosho-route', name: 'Lemosho route', serviceLine: 'KILIMANJARO', description: 'The long western approach across the Shira Plateau, in tents. Six to eight days, with very good acclimatisation on the longer versions.', image: 'kili-trail' },
  { slug: 'machame-route', name: 'Machame route', serviceLine: 'KILIMANJARO', description: 'The well-known southern route through forest, moorland and the Barranco Wall, in tents. Six or seven days.', image: 'kili-hikers' },
  { slug: 'marangu-route', name: 'Marangu route', serviceLine: 'KILIMANJARO', description: 'The only route with sleeping huts instead of tents, going up and down the same path on the south-east side.' },
  { slug: 'rongai-route', name: 'Rongai route', serviceLine: 'KILIMANJARO', description: 'The quiet northern approach from near the Kenyan border, drier than the south and gentler underfoot.', image: 'kili-forest' },
  { slug: 'umbwe-route', name: 'Umbwe route', serviceLine: 'KILIMANJARO', description: 'The shortest and steepest way to Barranco, for fit and experienced trekkers who want a quiet trail.', image: 'kili-summit-snow' },
  // Zanzibar
  { slug: 'zanzibar-beach-holidays', name: 'Beach holidays', serviceLine: 'ZANZIBAR', description: 'Days by the Indian Ocean on the north or east coast, with as much or as little planned as you like.', image: 'zanzibar-beach-palms' },
  { slug: 'zanzibar-excursions', name: 'Excursions', serviceLine: 'ZANZIBAR', description: 'Half-day and full-day outings: spice farms, Jozani Forest, Prison Island, sandbanks and sunset dhow cruises.', image: 'dhow-sunset' },
  { slug: 'zanzibar-island-tours', name: 'Island tours', serviceLine: 'ZANZIBAR', description: 'Stone Town on foot and the island beyond the beaches, with a local guide.', image: 'stone-town-alley' },
  { slug: 'zanzibar-snorkeling-marine', name: 'Snorkeling & marine', serviceLine: 'ZANZIBAR', description: 'Reef snorkeling, boat trips and time on the water around Unguja and its small islands.', image: 'sea-turtle' },
  { slug: 'zanzibar-honeymoon', name: 'Honeymoon', serviceLine: 'ZANZIBAR', description: 'Quiet stretches of beach, dinners by the water and unhurried days for two.', image: 'zanzibar-hammock' },
  { slug: 'safari-beach-combo', name: 'Safari + beach combo', serviceLine: 'ZANZIBAR', description: 'A northern Tanzania safari followed by a short flight to Zanzibar to rest by the sea.', image: 'zanzibar-aerial-boat' },
  // Cultural & adventure
  { slug: 'cultural-tours', name: 'Cultural tours', serviceLine: 'CULTURAL_ADVENTURE', description: 'Time with the people who live beside the parks: markets, farms, kitchens and village walks.' },
  { slug: 'community-experiences', name: 'Community experiences', serviceLine: 'CULTURAL_ADVENTURE', description: 'Visits run by village groups themselves, where your fee stays with the community that hosts you.' },
  { slug: 'walking-safaris', name: 'Walking safaris', serviceLine: 'CULTURAL_ADVENTURE', description: 'On foot with a ranger, at the pace of tracks, birds and small things you miss from a vehicle.', image: 'manyara-lake' },
  { slug: 'hot-air-balloon-safaris', name: 'Hot air balloon safaris', serviceLine: 'CULTURAL_ADVENTURE', description: 'A dawn flight over the plains with a licensed balloon operator, added to a safari.', image: 'serengeti-balloons' },
  { slug: 'photography-tours', name: 'Photography tours', serviceLine: 'CULTURAL_ADVENTURE', description: 'Trips shaped around light and subject, for people who travel with a camera first.' },
  { slug: 'tailor-made-trips', name: 'Tailor-made trips', serviceLine: 'CULTURAL_ADVENTURE', description: 'Tell us your dates, interests and budget and we plan the route from a blank page.' },
  // Day trips
  { slug: 'day-trips-from-moshi', name: 'Day trips from Moshi', serviceLine: 'DAY_TRIP', description: 'Waterfalls, coffee farms, springs and short hikes within easy reach of Moshi, back in town by evening.', image: 'kili-forest' },
];

// ───────────────────────── Destinations ─────────────────────────

const DESTINATIONS: DestinationSeed[] = [
  {
    slug: 'serengeti-national-park',
    name: 'Serengeti National Park',
    region: 'Northern Tanzania',
    summary: 'Open grassland to the horizon, big cats on the kopjes, and the wildebeest migration moving through it all year.',
    description: paragraphs(
      'The Serengeti is Tanzania\'s oldest national park and a UNESCO World Heritage Site, covering roughly 14,750 square kilometres of grassland, woodland and river valley in the north of the country. Its name comes from the Maasai word "siringet", usually translated as the place where the land runs on forever, and that is exactly how it feels when you first drive out onto the plains.',
      'It is best known for the Great Migration: well over a million wildebeest, with zebra and gazelle, following the rain in a rough clockwise loop between the southern plains and the Mara River in the north. The herds are not in one place for long, so where you stay should depend on the month you travel. Away from the migration the park has resident wildlife all year, and the central Seronera valley is one of the most reliable places in Africa to see lion, leopard and cheetah.',
      'The park is large and each part has its own character. The south is short-grass plain, green and full of calves early in the year. The centre has rivers, acacia woodland and granite kopjes. The Western Corridor follows the Grumeti River, and the north is hilly, quieter country cut by the Mara River.',
    ),
    attractions: [
      'The Great Migration of wildebeest and zebra',
      'Seronera valley, known for lion, leopard and cheetah',
      'Mara River crossings in the north, roughly July to October',
      'Calving season on the southern plains around Ndutu, roughly January to March',
      'Granite kopjes such as Simba and Moru',
      'Sunrise hot air balloon flights',
    ],
    bestTimeToVisit:
      'There is wildlife all year. June to October is dry and the easiest time for game viewing, with the herds usually in the west and north. December to March is green, with calving on the southern plains. April and May bring the long rains: fewer visitors, some muddy tracks, and lower rates at many camps.',
    latitude: -2.3333,
    longitude: 34.8333,
    hero: 'wildebeest-crossing',
    gallery: ['lionesses-grass', 'serengeti-balloons', 'leopard-tree', 'serengeti-acacia-sunset'],
    featured: true,
    seoTitle: 'Serengeti National Park safaris',
    seoDescription: 'What to expect in the Serengeti: the Great Migration month by month, the different parts of the park, and when to go.',
  },
  {
    slug: 'ngorongoro-crater',
    name: 'Ngorongoro Crater',
    region: 'Arusha Region, northern Tanzania',
    summary: 'A collapsed volcano with a floor full of wildlife, and one of the few places in Tanzania where you may see black rhino.',
    description: paragraphs(
      'Ngorongoro is the caldera of a volcano that collapsed in on itself two to three million years ago. What is left is a bowl about 19 kilometres across with walls around 600 metres high, and a floor of grassland, swamp, forest and a shallow soda lake. You sleep on or near the rim, at over 2,200 metres, and drive down into the crater in the early morning.',
      'Because there is water and grazing all year, most of the animals on the crater floor stay there. In a single game drive it is common to see lion, elephant, buffalo, hippo, zebra, wildebeest and hyena, and this is one of the best chances in the country of seeing black rhino. Flamingos often feed on Lake Magadi in the middle of the crater.',
      'The crater sits inside the Ngorongoro Conservation Area, a UNESCO World Heritage Site where Maasai herders live and graze cattle alongside wildlife. The same area holds Olduvai Gorge, one of the most important sites for the study of early humans.',
    ),
    attractions: [
      'Game drives on the crater floor',
      'Black rhino',
      'Lake Magadi and its flamingos',
      'Lerai Forest, favoured by elephant bulls',
      'Views from the crater rim',
      'Olduvai Gorge and its museum',
    ],
    bestTimeToVisit:
      'Good all year because the wildlife does not leave. June to October is dry, with short grass and cold mornings on the rim. November to May is greener and often quieter. Bring a warm layer in any month: the rim is high and nights are cold.',
    latitude: -3.1746,
    longitude: 35.5872,
    hero: 'ngorongoro-view',
    gallery: ['rhinos', 'zebras-plain', 'flamingos', 'jeep-buffalo-herd'],
    featured: true,
    seoTitle: 'Ngorongoro Crater safaris',
    seoDescription: 'Ngorongoro Crater explained: how a visit works, the wildlife on the crater floor, and the best time of year to go.',
  },
  {
    slug: 'tarangire-national-park',
    name: 'Tarangire National Park',
    region: 'Manyara Region, northern Tanzania',
    summary: 'Baobab country, and in the dry season some of the largest elephant herds in northern Tanzania.',
    description: paragraphs(
      'Tarangire is named after the river that runs through it. In the dry months that river is the only permanent water for a long way around, and animals walk in from the surrounding Maasai Steppe to drink. The result, from about June to October, is a concentration of wildlife along the riverbanks that few parks can match.',
      'It is the elephants people remember: family herds digging in the sand of the riverbed, and bulls stripping bark from baobab trees that are many hundreds of years old. The park also has lion, leopard, giraffe, buffalo and large herds of zebra and wildebeest in season, along with a very long bird list.',
      'Tarangire covers about 2,850 square kilometres and is around two hours by road from Arusha, which makes it a natural first or last stop on a northern safari. It is usually quieter than its neighbours.',
    ),
    attractions: [
      'Large elephant herds along the Tarangire River',
      'Ancient baobab trees',
      'Silale Swamp',
      'Dry-season gatherings of zebra, wildebeest and buffalo',
      'Birdwatching, with several hundred species recorded',
    ],
    bestTimeToVisit:
      'June to October, when the surrounding land is dry and animals gather at the river. From November to May the park is green and good for birds, but the herds spread out and are harder to find.',
    latitude: -3.95,
    longitude: 35.97,
    hero: 'elephants-river',
    gallery: ['elephants-sunset', 'elephant-drinking', 'giraffe-golden'],
    featured: true,
    seoTitle: 'Tarangire National Park safaris',
    seoDescription: 'Tarangire National Park: elephants, baobabs and the river that draws wildlife in the dry season. When to go and what you may see.',
  },
  {
    slug: 'lake-manyara',
    name: 'Lake Manyara',
    region: 'Arusha and Manyara Regions, northern Tanzania',
    summary: 'A narrow park between the Rift Valley wall and a soda lake, with forest, hot springs and a great many birds.',
    description: paragraphs(
      'Lake Manyara National Park lies at the foot of the Great Rift Valley escarpment. In a short drive you pass through groundwater forest fed by springs from the cliff, then open floodplain, then acacia woodland, with the shallow alkaline lake stretching away on one side.',
      'The forest is home to large troops of baboons and blue monkeys, and elephants are often seen close to the road. The lake draws pelicans, storks and, when water levels suit them, flamingos in large numbers. The park is known for lions that climb trees; they do, but sightings are a matter of luck and should not be expected.',
      'Manyara is small, so half a day is enough for a game drive. It combines well with a walk or bicycle ride through the farming town of Mto wa Mbu at the park gate, and the park also offers a treetop walkway and ranger-led walks.',
    ),
    attractions: [
      'Groundwater forest with baboons and blue monkeys',
      'Waterbirds on the lake, with flamingos in some seasons',
      'Elephants in the acacia woodland',
      'Maji Moto hot springs',
      'Treetop canopy walkway',
      'Mto wa Mbu village at the park gate',
    ],
    bestTimeToVisit:
      'June to October for general game viewing. November to May is the best time for birds and for seeing the forest and the escarpment waterfalls at their greenest.',
    latitude: -3.5,
    longitude: 35.83,
    hero: 'manyara-lake',
    gallery: ['manyara-elephant', 'flamingos', 'safari-vehicle-road'],
    seoTitle: 'Lake Manyara National Park',
    seoDescription: 'Lake Manyara: a small park under the Rift Valley wall with forest, birdlife and elephants, and Mto wa Mbu village at its gate.',
  },
  {
    slug: 'mount-kilimanjaro',
    name: 'Mount Kilimanjaro',
    region: 'Kilimanjaro Region, northern Tanzania',
    summary: 'Africa\'s highest mountain at 5,895 metres, and a summit you can reach on foot without technical climbing.',
    description: paragraphs(
      'Kilimanjaro stands alone above the plains of northern Tanzania, the highest mountain in Africa and the highest free-standing mountain in the world. It is a dormant volcano with three cones: Shira in the west, the jagged Mawenzi in the east, and Kibo in the middle, whose crater rim carries Uhuru Peak at 5,895 metres.',
      'No ropes or climbing skills are needed on the standard routes. The difficulty is the altitude. A climb passes through five distinct zones in a few days, from farmland and rainforest through heath and moorland to alpine desert and the ice of the summit, and the body needs time to adjust. Routes that take seven or eight days give that time and have a noticeably better record than the short ones.',
      'There are several routes to choose from. Marangu is the only one with huts. Machame and Lemosho approach from the south and west and are the most varied. Rongai comes in from the drier north, and Umbwe is short and steep. Every climber must go with a licensed guide, and the mountain is protected as Kilimanjaro National Park, a UNESCO World Heritage Site. We are based in Moshi, the town at its foot.',
    ),
    attractions: [
      'Uhuru Peak, 5,895 m, the highest point in Africa',
      'Sunrise from Stella Point or Gilman\'s Point on the crater rim',
      'The Barranco Wall',
      'Shira Plateau',
      'Lava Tower, 4,630 m',
      'Giant groundsels and lobelias in the moorland',
      'Montane rainforest with colobus monkeys',
    ],
    bestTimeToVisit:
      'The two drier periods are the most popular: January to early March, and June to October. The long rains in April and May make the trails wet and the views cloudy. November often has short rains. The mountain can be climbed in any month, and the summit is cold all year.',
    latitude: -3.0674,
    longitude: 37.3556,
    hero: 'kili-peak',
    gallery: ['kili-hikers', 'kili-camp-tent', 'kili-trail', 'kili-summit-snow'],
    featured: true,
    seoTitle: 'Climbing Mount Kilimanjaro',
    seoDescription: 'Mount Kilimanjaro from Moshi: the routes, the altitude, the best months to climb and what the mountain is like from forest to summit.',
  },
  {
    slug: 'zanzibar',
    name: 'Zanzibar',
    region: 'Zanzibar Archipelago, Indian Ocean',
    summary: 'White sand, warm water and the old trading port of Stone Town, a short flight from the safari parks.',
    description: paragraphs(
      'Zanzibar is an archipelago off the coast of Tanzania. Most visitors stay on the main island, Unguja, which is what people usually mean when they say Zanzibar. It is a short flight from Arusha, Kilimanjaro or Dar es Salaam, and for many travellers it is where a safari or a Kilimanjaro climb ends: a few days with nothing to do but swim and eat well.',
      'The beaches differ from coast to coast. Nungwi and Kendwa in the north have deep water at any tide. The east coast, around Paje and Jambiani, has a wide lagoon behind the reef where the sea goes out a long way at low tide and seaweed farmers work the shallows. Offshore there is good snorkeling and diving, especially around Mnemba Atoll.',
      'Stone Town, the old quarter of the capital, is a UNESCO World Heritage Site: a tight maze of coral-stone houses, carved wooden doors, mosques and markets shaped by centuries of trade between Africa, Arabia, India and Europe. Inland are the spice farms that gave the islands their nickname, and Jozani Forest, home of the Zanzibar red colobus monkey. Zanzibar is mostly Muslim, and modest dress away from the beach is appreciated.',
    ),
    attractions: [
      'Stone Town, a UNESCO World Heritage Site',
      'Beaches at Nungwi, Kendwa, Paje and Jambiani',
      'Snorkeling and diving around Mnemba Atoll',
      'Spice farm tours',
      'Jozani Forest and its red colobus monkeys',
      'Prison Island and its giant tortoises',
      'Sunset dhow cruises',
    ],
    bestTimeToVisit:
      'June to October is dry and a little cooler. December to February is hot and dry. The long rains fall from about March to May, when some hotels close, and there are usually shorter rains in November.',
    latitude: -6.1659,
    longitude: 39.2026,
    hero: 'zanzibar-beach-palms',
    gallery: ['stone-town-alley', 'dhow-sunset', 'zanzibar-aerial-boat', 'sea-turtle'],
    featured: true,
    seoTitle: 'Zanzibar holidays',
    seoDescription: 'Zanzibar beaches, Stone Town, spice farms and reefs: which coast to choose, what to do, and the best time of year to go.',
  },
  {
    slug: 'nyerere-national-park',
    name: 'Nyerere National Park',
    region: 'Southern Tanzania',
    summary: 'A very large, little-visited park on the Rufiji River, where you can go on safari by boat and on foot as well as by vehicle.',
    description: paragraphs(
      'Nyerere National Park was created in 2019 from the northern part of the Selous Game Reserve and named after Tanzania\'s first president, Julius Nyerere. At more than 30,000 square kilometres it is the largest national park in the country, and it sees a small fraction of the visitors that the northern parks do.',
      'The Rufiji River runs through it, spreading into channels, lagoons and lakes lined with palms. That water makes boat safaris possible, drifting past hippos, crocodiles and birds, with elephants and buffalo coming down to drink. Walking safaris with an armed ranger are also offered here, and game drives cover the woodland and open country away from the river.',
      'The park is one of the better places in Tanzania to look for African wild dog, alongside lion, giraffe, elephant and large numbers of antelope. Most visitors arrive by light aircraft from Dar es Salaam or Zanzibar, which makes it an easy match with a beach stay.',
    ),
    attractions: [
      'Boat safaris on the Rufiji River and its lakes',
      'Walking safaris with a ranger',
      'African wild dog',
      'Hippos and crocodiles in large numbers',
      'Few other vehicles',
    ],
    bestTimeToVisit:
      'June to October, when it is dry and animals stay close to the river and lakes. Many camps close during the long rains, from about March to May, when roads become impassable.',
    latitude: -7.75,
    longitude: 38.2,
    hero: 'lion-pride',
    gallery: ['safari-vehicle-grass', 'elephants-sunset', 'giraffe-golden'],
    seoTitle: 'Nyerere National Park safaris',
    seoDescription: 'Nyerere National Park, formerly part of Selous: boat and walking safaris on the Rufiji River in the quiet south of Tanzania.',
  },
  {
    slug: 'mkomazi-national-park',
    name: 'Mkomazi National Park',
    region: 'Kilimanjaro and Tanga Regions, northern Tanzania',
    summary: 'Dry, wide country below the Pare Mountains, a few hours from Moshi, with a rhino sanctuary and very few visitors.',
    description: paragraphs(
      'Mkomazi lies east of Moshi, between the Pare and Usambara mountains and the Kenyan border, where it joins Tsavo West National Park. It became a national park in 2008. The landscape is semi-arid savannah: grey-green bush, baobabs and rocky hills, with Kilimanjaro visible to the north-west on a clear morning.',
      'The park is known for its conservation work. A fenced sanctuary protects black rhino, and there is a breeding programme for African wild dog. Out in the park you may find giraffe, zebra, eland, hartebeest and elephant, along with dry-country animals that are hard to see elsewhere in northern Tanzania, such as gerenuk, lesser kudu and fringe-eared oryx.',
      'Wildlife is more thinly spread here than in Tarangire or the Serengeti, and Mkomazi suits people who value space and quiet over numbers. Its closeness to Moshi makes it a good choice for a short safari before or after a Kilimanjaro climb.',
    ),
    attractions: [
      'Black rhino sanctuary',
      'African wild dog breeding programme',
      'Gerenuk, lesser kudu and fringe-eared oryx',
      'Views of the Pare and Usambara mountains',
      'Dry-country birdlife',
    ],
    bestTimeToVisit:
      'June to October is driest and best for finding animals. The park turns green after the rains, from about November to May, which is good for birds and scenery but makes wildlife harder to see.',
    latitude: -4.0,
    longitude: 38.0,
    hero: 'kili-giraffes',
    gallery: ['rhinos', 'zebras-plain', 'safari-vehicle-grass'],
    seoTitle: 'Mkomazi National Park',
    seoDescription: 'Mkomazi National Park near Moshi: a quiet dry-country park with a black rhino sanctuary, good for a short safari around a Kilimanjaro climb.',
  },
];

// ───────────────────────── Shared package text ─────────────────────────

const KILI_INCLUDED = [
  'Kilimanjaro National Park entry, camping and rescue fees',
  'Licensed mountain guide, assistant guides, cook and porters',
  'Mountain tents, sleeping mats and a mess tent with table and chairs',
  'All meals on the mountain and treated drinking water',
  'Transfers between Moshi and the park gates',
];

const KILI_EXCLUDED = [
  'International and domestic flights',
  'Tanzania visa',
  'Travel insurance that covers trekking to 6,000 m',
  'Hotel nights in Moshi before and after the climb, unless added to your quote',
  'Personal clothing and equipment, including a sleeping bag',
  'Tips for the mountain crew',
  'Drinks and personal expenses',
];

const SAFARI_INCLUDED = [
  'Private 4x4 safari vehicle with a pop-up roof',
  'Professional English-speaking driver-guide',
  'Park and conservation area entry fees for the route described',
  'Accommodation and meals as described in the itinerary',
  'Drinking water during game drives',
  'Pick-up and drop-off in Moshi or Arusha',
];

const SAFARI_EXCLUDED = [
  'International flights',
  'Tanzania visa',
  'Travel insurance',
  'Tips for your guide and lodge staff',
  'Drinks at lodges and camps, unless stated',
  'Optional activities such as balloon flights and village visits',
  'Personal expenses',
];

const DAY_TRIP_EXCLUDED = ['Tips for your guide', 'Drinks other than water', 'Personal expenses', 'Travel insurance'];

const SAFARI_STAY = (area: string) => `Lodge or tented camp ${area}, chosen to match your comfort level`;

const KILI_NOTE =
  'The days below are the days on the mountain. Most people add a night in Moshi before and after, which we can include in your quote. Altitudes are approximate, and your guide may adjust the plan on the mountain for weather or for how the group is coping.';

// Days shared by the routes that join the southern circuit (Lemosho, Machame, Umbwe).

const lavaTowerToBarranco = (from: string, fromAlt: string): DaySeed => ({
  title: `${from} to Barranco Camp via Lava Tower`,
  description: `An important day for acclimatisation. You climb steadily out of the moorland into alpine desert, reaching Lava Tower at about 4,630 m for lunch, then drop down into the Barranco Valley to sleep much lower, among giant groundsels. Walking high and sleeping low like this helps your body prepare for the summit.`,
  activities: ['Trek through alpine desert', 'Lunch at Lava Tower', 'Descent into the Barranco Valley'],
  locations: [`${from} (${fromAlt})`, 'Lava Tower (4,630 m)', 'Barranco Camp (3,960 m)'],
  accommodation: 'Barranco Camp, 3,960 m (tents)',
  meals: 'Breakfast, lunch, dinner',
  travelTime: '6 to 8 hours walking, about 10 km',
});

const barrancoToKaranga: DaySeed = {
  title: 'Barranco Camp to Karanga Camp',
  description:
    'The day starts with the Barranco Wall, a steep scramble of about an hour and a half where you use your hands in places. It looks harder than it is and is a favourite part of the climb for many people. From the top the trail rolls across ridges and valleys to Karanga, a short day that leaves the afternoon free to rest.',
  activities: ['Scramble up the Barranco Wall', 'Ridge walk below the southern glaciers', 'Afternoon rest'],
  locations: ['Barranco Camp (3,960 m)', 'Barranco Wall', 'Karanga Camp (3,995 m)'],
  accommodation: 'Karanga Camp, 3,995 m (tents)',
  meals: 'Breakfast, lunch, dinner',
  travelTime: '4 to 5 hours walking, about 5 km',
};

const karangaToBarafu: DaySeed = {
  title: 'Karanga Camp to Barafu Camp',
  description:
    'A short, steady climb over bare rock and scree to Barafu, the base camp for the summit. You arrive by lunchtime, eat, prepare your summit clothes and try to sleep through the afternoon and early evening, because the next day starts around midnight.',
  activities: ['Climb to base camp', 'Summit briefing and kit check', 'Early dinner and rest'],
  locations: ['Karanga Camp (3,995 m)', 'Barafu Camp (4,673 m)'],
  accommodation: 'Barafu Camp, 4,673 m (tents)',
  meals: 'Breakfast, lunch, dinner',
  travelTime: '3 to 4 hours walking, about 4 km',
};

const barrancoToBarafu: DaySeed = {
  title: 'Barranco Camp to Barafu Camp via Karanga',
  description:
    'A long day. It begins with the scramble up the Barranco Wall, then crosses a series of ridges to the Karanga Valley, where you stop for lunch. From there the trail climbs over bare rock to Barafu, the base camp for the summit. You eat early, prepare your summit clothes and rest, because the next day starts around midnight.',
  activities: ['Scramble up the Barranco Wall', 'Lunch in the Karanga Valley', 'Climb to base camp', 'Summit briefing and early night'],
  locations: ['Barranco Camp (3,960 m)', 'Karanga (3,995 m)', 'Barafu Camp (4,673 m)'],
  accommodation: 'Barafu Camp, 4,673 m (tents)',
  meals: 'Breakfast, lunch, dinner',
  travelTime: '7 to 9 hours walking, about 9 km',
};

const summitToMweka: DaySeed = {
  title: 'Summit night: Barafu to Uhuru Peak, then down to Mweka Camp',
  description:
    'You set off around midnight by head torch, zigzagging slowly up steep scree in the cold. It is the hardest part of the climb. Most groups reach Stella Point on the crater rim around sunrise, and from there it is about an hour along the rim to Uhuru Peak, 5,895 m, the highest point in Africa. After photographs you descend to Barafu for a rest and a meal, then continue down to Mweka Camp in the forest, where the air is thick again and sleep comes easily.',
  activities: ['Midnight start for the summit', 'Sunrise near Stella Point', 'Uhuru Peak', 'Long descent to the forest'],
  locations: ['Barafu Camp (4,673 m)', 'Stella Point (5,756 m)', 'Uhuru Peak (5,895 m)', 'Mweka Camp (3,100 m)'],
  accommodation: 'Mweka Camp, 3,100 m (tents)',
  meals: 'Breakfast, lunch, dinner',
  travelTime: '11 to 15 hours walking in total: about 5 km up and 12 km down',
};

const mwekaToGate: DaySeed = {
  title: 'Mweka Camp to Mweka Gate, and back to Moshi',
  description:
    'A last walk down through the rainforest, often muddy, with a good chance of seeing colobus monkeys in the trees. At the gate you sign out and say goodbye to the crew. Climbers who reached Stella Point or Uhuru Peak receive their certificates, and we drive you back to Moshi for a hot shower.',
  activities: ['Descent through the rainforest', 'Sign out and collect certificates', 'Transfer to Moshi'],
  locations: ['Mweka Camp (3,100 m)', 'Mweka Gate (1,640 m)', 'Moshi'],
  meals: 'Breakfast',
  travelTime: '3 to 4 hours walking, about 10 km, then about 45 minutes by road',
};

const londorossiToBigTree: DaySeed = {
  title: 'Moshi to Londorossi Gate and Mti Mkubwa Camp',
  description:
    'We drive from Moshi around the mountain to Londorossi Gate on its western side to register, then continue by track to the Lemosho trailhead. The first walk is a gentle one through thick montane forest, where you may hear colobus monkeys before you see them. Camp is in a clearing known as Mti Mkubwa, "big tree".',
  activities: ['Registration at Londorossi Gate', 'Forest walk to the first camp'],
  locations: ['Moshi', 'Londorossi Gate (2,100 m)', 'Mti Mkubwa Camp (2,650 m)'],
  accommodation: 'Mti Mkubwa Camp, 2,650 m (tents)',
  meals: 'Lunch, dinner',
  travelTime: '3 to 4 hours by road, then 3 to 4 hours walking, about 6 km',
};

// ───────────────────────── Packages ─────────────────────────

const PACKAGES: PackageSeed[] = [
  // ── Kilimanjaro ──
  {
    slug: 'kilimanjaro-lemosho-route-8-days',
    title: 'Kilimanjaro Lemosho Route, 8 days',
    serviceLine: 'KILIMANJARO',
    category: 'lemosho-route',
    summary: 'The long way up from the west, across the Shira Plateau and round the southern side of Kibo, with eight days to get used to the altitude.',
    description: paragraphs(
      'If you have the time, this is the version of Kilimanjaro we would point most people towards. Lemosho starts in the forest on the quiet western side, climbs onto the wide Shira Plateau, then joins the southern circuit under the glaciers of Kibo before the summit push from Barafu.',
      'Eight days matters. The extra nights on the plateau and at Karanga let your body adjust gradually, and the walking days are shorter, so you arrive at base camp with more in reserve. You sleep in tents throughout, and the crew carries and sets up camp.',
      KILI_NOTE,
    ),
    highlights: [
      'Eight days on the mountain for gradual acclimatisation',
      'A quiet start through forest on the western side',
      'Two nights on the Shira Plateau',
      'Lava Tower and the Barranco Wall',
      'Summit attempt via Stella Point to Uhuru Peak, 5,895 m',
    ],
    durationDays: 8,
    durationNights: 7,
    difficulty: 'CHALLENGING',
    routeName: 'Lemosho',
    travelStyles: ['PRIVATE', 'GROUP'],
    accommodationTiers: ['STANDARD'],
    minTravelers: 1,
    startLocation: 'Moshi',
    endLocation: 'Moshi',
    included: KILI_INCLUDED,
    excluded: KILI_EXCLUDED,
    destinations: ['mount-kilimanjaro'],
    hero: 'kili-trail',
    gallery: ['kili-hikers', 'kili-camp-tent', 'kili-summit-snow', 'kili-peak'],
    featured: true,
    seoTitle: 'Kilimanjaro Lemosho Route 8 days',
    seoDescription: 'Climb Kilimanjaro by the 8-day Lemosho route: day-by-day itinerary, camps and altitudes, and what is included. Planned from Moshi.',
    itinerary: [
      londorossiToBigTree,
      {
        title: 'Mti Mkubwa Camp to Shira 1 Camp',
        description:
          'The trail climbs steeply out of the forest into heath and moorland, then crosses the Shira Ridge. As you come over the top the plateau opens in front of you, with Kibo at its far side. Camp is by a stream at the edge of the plateau.',
        activities: ['Climb out of the forest', 'Cross the Shira Ridge', 'First clear views of Kibo'],
        locations: ['Mti Mkubwa Camp (2,650 m)', 'Shira Ridge', 'Shira 1 Camp (3,610 m)'],
        accommodation: 'Shira 1 Camp, 3,610 m (tents)',
        meals: 'Breakfast, lunch, dinner',
        travelTime: '5 to 6 hours walking, about 8 km',
      },
      {
        title: 'Shira 1 Camp to Shira 2 Camp',
        description:
          'An easy day across the plateau, the remains of the oldest of Kilimanjaro\'s three volcanoes. If the group is feeling well there is an optional detour to Shira Cathedral, a rock buttress on the southern rim with wide views. The gentle gain in height is deliberate: this is a day for adjusting.',
        activities: ['Walk across the Shira Plateau', 'Optional side trip to Shira Cathedral', 'Short acclimatisation walk above camp'],
        locations: ['Shira 1 Camp (3,610 m)', 'Shira Cathedral', 'Shira 2 Camp (3,850 m)'],
        accommodation: 'Shira 2 Camp, 3,850 m (tents)',
        meals: 'Breakfast, lunch, dinner',
        travelTime: '3 to 5 hours walking, about 7 km',
      },
      lavaTowerToBarranco('Shira 2 Camp', '3,850 m'),
      barrancoToKaranga,
      karangaToBarafu,
      summitToMweka,
      mwekaToGate,
    ],
  },
  {
    slug: 'kilimanjaro-lemosho-route-7-days',
    title: 'Kilimanjaro Lemosho Route, 7 days',
    serviceLine: 'KILIMANJARO',
    category: 'lemosho-route',
    summary: 'The same western approach across the Shira Plateau in seven days, going from Barranco to base camp in one push.',
    description: paragraphs(
      'This is the Lemosho route with one night fewer. You keep the quiet forest start and both nights on the Shira Plateau, which are the heart of the acclimatisation, and save a day by walking from Barranco to Barafu without stopping overnight at Karanga.',
      'That makes the day before the summit a long one. It suits people who are comfortable with back-to-back hill days and cannot spare the eighth day. If you can, we still suggest the eight-day version.',
      KILI_NOTE,
    ),
    highlights: [
      'Seven days on the mountain',
      'Forest start on the quiet western side',
      'Two nights on the Shira Plateau',
      'Lava Tower and the Barranco Wall',
      'Summit attempt via Stella Point to Uhuru Peak, 5,895 m',
    ],
    durationDays: 7,
    durationNights: 6,
    difficulty: 'CHALLENGING',
    routeName: 'Lemosho',
    travelStyles: ['PRIVATE', 'GROUP'],
    accommodationTiers: ['STANDARD'],
    minTravelers: 1,
    startLocation: 'Moshi',
    endLocation: 'Moshi',
    included: KILI_INCLUDED,
    excluded: KILI_EXCLUDED,
    destinations: ['mount-kilimanjaro'],
    hero: 'kili-hikers',
    gallery: ['kili-trail', 'kili-camp-tent', 'kili-peak', 'kili-forest'],
    seoTitle: 'Kilimanjaro Lemosho Route 7 days',
    seoDescription: 'The 7-day Lemosho route up Kilimanjaro: full itinerary with camps and altitudes, difficulty and inclusions. Planned from Moshi.',
    itinerary: [
      londorossiToBigTree,
      {
        title: 'Mti Mkubwa Camp to Shira 1 Camp',
        description:
          'The trail climbs steeply out of the forest into heath and moorland and crosses the Shira Ridge. From the top the plateau lies open ahead, with Kibo on the far side. Camp is by a stream at the plateau\'s edge.',
        activities: ['Climb out of the forest', 'Cross the Shira Ridge', 'First clear views of Kibo'],
        locations: ['Mti Mkubwa Camp (2,650 m)', 'Shira Ridge', 'Shira 1 Camp (3,610 m)'],
        accommodation: 'Shira 1 Camp, 3,610 m (tents)',
        meals: 'Breakfast, lunch, dinner',
        travelTime: '5 to 6 hours walking, about 8 km',
      },
      {
        title: 'Shira 1 Camp to Shira 2 Camp',
        description:
          'A gentle walk across the Shira Plateau with Kibo growing larger all morning. There is time in the afternoon for a short walk above camp and back, which helps with the altitude.',
        activities: ['Walk across the Shira Plateau', 'Short acclimatisation walk above camp'],
        locations: ['Shira 1 Camp (3,610 m)', 'Shira 2 Camp (3,850 m)'],
        accommodation: 'Shira 2 Camp, 3,850 m (tents)',
        meals: 'Breakfast, lunch, dinner',
        travelTime: '3 to 4 hours walking, about 7 km',
      },
      lavaTowerToBarranco('Shira 2 Camp', '3,850 m'),
      barrancoToBarafu,
      summitToMweka,
      mwekaToGate,
    ],
  },
  {
    slug: 'kilimanjaro-lemosho-route-6-days',
    title: 'Kilimanjaro Lemosho Route, 6 days',
    serviceLine: 'KILIMANJARO',
    category: 'lemosho-route',
    summary: 'Lemosho at its shortest: six demanding days for strong walkers, ideally already used to altitude.',
    description: paragraphs(
      'The six-day Lemosho covers the same ground as the longer versions with two nights fewer. You cross the Shira Plateau in a single long day and go from Barranco to base camp without the stop at Karanga.',
      'We want to be plain about it: the pace leaves less time to acclimatise, and that is the main reason people turn back on Kilimanjaro. This version makes sense if you have recently been at altitude, for example on Mount Meru, or are an experienced trekker who is short of time. For everyone else we recommend seven or eight days.',
      KILI_NOTE,
    ),
    highlights: [
      'Six days on the mountain',
      'Forest start on the quiet western side',
      'Shira Plateau crossing in one day',
      'Lava Tower and the Barranco Wall',
      'Summit attempt via Stella Point to Uhuru Peak, 5,895 m',
    ],
    durationDays: 6,
    durationNights: 5,
    difficulty: 'STRENUOUS',
    routeName: 'Lemosho',
    travelStyles: ['PRIVATE'],
    accommodationTiers: ['STANDARD'],
    minTravelers: 1,
    startLocation: 'Moshi',
    endLocation: 'Moshi',
    included: KILI_INCLUDED,
    excluded: KILI_EXCLUDED,
    destinations: ['mount-kilimanjaro'],
    hero: 'kili-camp-tent',
    gallery: ['kili-trail', 'kili-summit-snow', 'kili-forest'],
    seoTitle: 'Kilimanjaro Lemosho Route 6 days',
    seoDescription: 'The 6-day Lemosho route: a fast, demanding Kilimanjaro climb for strong, acclimatised trekkers. Itinerary, camps and altitudes.',
    itinerary: [
      londorossiToBigTree,
      {
        title: 'Mti Mkubwa Camp to Shira 2 Camp',
        description:
          'A long day that covers what the slower itineraries split in two. You climb out of the forest, cross the Shira Ridge and walk the length of the plateau to Shira 2, gaining about 1,200 metres. Go slowly and drink plenty.',
        activities: ['Climb out of the forest', 'Cross the Shira Ridge', 'Traverse the Shira Plateau'],
        locations: ['Mti Mkubwa Camp (2,650 m)', 'Shira 1 (3,610 m)', 'Shira 2 Camp (3,850 m)'],
        accommodation: 'Shira 2 Camp, 3,850 m (tents)',
        meals: 'Breakfast, lunch, dinner',
        travelTime: '8 to 9 hours walking, about 15 km',
      },
      lavaTowerToBarranco('Shira 2 Camp', '3,850 m'),
      barrancoToBarafu,
      summitToMweka,
      mwekaToGate,
    ],
  },
  {
    slug: 'kilimanjaro-machame-route-6-days',
    title: 'Kilimanjaro Machame Route, 6 days',
    serviceLine: 'KILIMANJARO',
    category: 'machame-route',
    summary: 'The classic southern route in six days: rainforest, the Shira Plateau, Lava Tower, the Barranco Wall and the summit from Barafu.',
    description: paragraphs(
      'Machame is the route most people picture when they think of climbing Kilimanjaro. It starts in dense rainforest above Machame village, climbs to the edge of the Shira Plateau, then swings east under the southern icefields. The scenery changes every day.',
      'In six days it is a hard climb. The day over Lava Tower helps with acclimatisation, but the day before the summit is long, running from Barranco all the way to Barafu. If this is your first time at altitude, ask us about the seven-day version, which adds a night at Karanga.',
      KILI_NOTE,
    ),
    highlights: [
      'Six days on the mountain',
      'Rainforest start from Machame Gate',
      'Sunset over Mount Meru from Shira Cave Camp',
      'Lava Tower and the Barranco Wall',
      'Summit attempt via Stella Point to Uhuru Peak, 5,895 m',
    ],
    durationDays: 6,
    durationNights: 5,
    difficulty: 'STRENUOUS',
    routeName: 'Machame',
    travelStyles: ['PRIVATE', 'GROUP'],
    accommodationTiers: ['STANDARD'],
    minTravelers: 1,
    startLocation: 'Moshi',
    endLocation: 'Moshi',
    included: KILI_INCLUDED,
    excluded: KILI_EXCLUDED,
    destinations: ['mount-kilimanjaro'],
    hero: 'kili-peak',
    gallery: ['kili-hikers', 'kili-camp-tent', 'kili-summit-snow', 'kili-trail'],
    featured: true,
    seoTitle: 'Kilimanjaro Machame Route 6 days',
    seoDescription: 'Climb Kilimanjaro by the 6-day Machame route: day-by-day itinerary, camps and altitudes, difficulty and what is included.',
    itinerary: [
      {
        title: 'Moshi to Machame Gate and Machame Camp',
        description:
          'A short drive from Moshi up through coffee and banana farms brings you to Machame Gate. After registration you walk into the rainforest on a well-made path that climbs steadily along a ridge. It is often damp and misty here. Camp is where the forest gives way to giant heather.',
        activities: ['Registration at Machame Gate', 'Rainforest walk along the ridge'],
        locations: ['Moshi', 'Machame Gate (1,800 m)', 'Machame Camp (2,835 m)'],
        accommodation: 'Machame Camp, 2,835 m (tents)',
        meals: 'Lunch, dinner',
        travelTime: 'About 1 hour by road, then 5 to 7 hours walking, about 11 km',
      },
      {
        title: 'Machame Camp to Shira Cave Camp',
        description:
          'A shorter, steeper day. The path leaves the last of the forest and climbs a rocky ridge through heath and moorland, with some easy scrambling, before levelling out onto the Shira Plateau. On a clear evening Mount Meru stands out to the west at sunset.',
        activities: ['Climb through heath and moorland', 'Easy rock scrambling', 'Sunset views towards Mount Meru'],
        locations: ['Machame Camp (2,835 m)', 'Shira Cave Camp (3,750 m)'],
        accommodation: 'Shira Cave Camp, 3,750 m (tents)',
        meals: 'Breakfast, lunch, dinner',
        travelTime: '4 to 6 hours walking, about 5 km',
      },
      lavaTowerToBarranco('Shira Cave Camp', '3,750 m'),
      barrancoToBarafu,
      summitToMweka,
      mwekaToGate,
    ],
  },
  {
    slug: 'kilimanjaro-umbwe-route-7-days',
    title: 'Kilimanjaro Umbwe Route, 7 days',
    serviceLine: 'KILIMANJARO',
    category: 'umbwe-route',
    summary: 'The steepest and most direct way onto the mountain, with a rest day at Barranco and a night at Karanga to make up for the fast start.',
    description: paragraphs(
      'Umbwe goes straight up. In two days it climbs a narrow forested ridge from the gate to Barranco, a height gain that other routes spread over three or four. It is steep, with tree roots for handholds in places, and it is the quietest of the southern routes.',
      'Because the first two days are so quick, altitude is the real risk here. This seven-day version adds an acclimatisation day at Barranco, with a walk up towards Lava Tower and back, and a night at Karanga before base camp. It is a route for fit walkers who are happy on steep ground, ideally with some experience of altitude.',
      KILI_NOTE,
    ),
    highlights: [
      'The most direct line up the southern side',
      'Very few other climbers for the first two days',
      'An acclimatisation day at Barranco',
      'The Barranco Wall',
      'Summit attempt via Stella Point to Uhuru Peak, 5,895 m',
    ],
    durationDays: 7,
    durationNights: 6,
    difficulty: 'STRENUOUS',
    routeName: 'Umbwe',
    travelStyles: ['PRIVATE'],
    accommodationTiers: ['STANDARD'],
    minTravelers: 1,
    startLocation: 'Moshi',
    endLocation: 'Moshi',
    included: KILI_INCLUDED,
    excluded: KILI_EXCLUDED,
    destinations: ['mount-kilimanjaro'],
    hero: 'kili-summit-snow',
    gallery: ['kili-forest', 'kili-camp-tent', 'kili-hikers'],
    seoTitle: 'Kilimanjaro Umbwe Route 7 days',
    seoDescription: 'The 7-day Umbwe route: Kilimanjaro\'s steepest approach with an added acclimatisation day. Itinerary, camps, altitudes and difficulty.',
    itinerary: [
      {
        title: 'Moshi to Umbwe Gate and Umbwe Cave Camp',
        description:
          'After registering at Umbwe Gate you follow a forestry track, then a path that narrows onto a ridge between two deep river valleys. The climb is steep and steady under tall, moss-covered trees. Camp is in the forest near a rock overhang.',
        activities: ['Registration at Umbwe Gate', 'Steep climb along a forested ridge'],
        locations: ['Moshi', 'Umbwe Gate (1,600 m)', 'Umbwe Cave Camp (2,850 m)'],
        accommodation: 'Umbwe Cave Camp, 2,850 m (tents)',
        meals: 'Lunch, dinner',
        travelTime: 'About 1 hour by road, then 5 to 7 hours walking, about 11 km',
      },
      {
        title: 'Umbwe Cave Camp to Barranco Camp',
        description:
          'The forest thins quickly into heather and then open moorland as the ridge steepens and narrows. There are rocky steps where you use your hands. When the cloud lifts, the southern face of Kibo is directly ahead. The ridge finally eases into the Barranco Valley and its giant groundsels.',
        activities: ['Ridge climb with some scrambling', 'First views of Kibo\'s southern face'],
        locations: ['Umbwe Cave Camp (2,850 m)', 'Barranco Camp (3,960 m)'],
        accommodation: 'Barranco Camp, 3,960 m (tents)',
        meals: 'Breakfast, lunch, dinner',
        travelTime: '4 to 6 hours walking, about 6 km',
      },
      {
        title: 'Acclimatisation day: Barranco to Lava Tower and back',
        description:
          'You have gained more than 2,300 metres in two days, so today is for letting your body catch up. Carrying only a day pack, you walk up towards Lava Tower at about 4,630 m, have lunch there, and return to sleep at Barranco. Climbing high and sleeping low is the most useful thing you can do before the summit.',
        activities: ['Day walk to Lava Tower', 'Return to Barranco to sleep low', 'Afternoon rest'],
        locations: ['Barranco Camp (3,960 m)', 'Lava Tower (4,630 m)'],
        accommodation: 'Barranco Camp, 3,960 m (tents)',
        meals: 'Breakfast, lunch, dinner',
        travelTime: '5 to 6 hours walking, about 7 km round trip',
      },
      barrancoToKaranga,
      karangaToBarafu,
      summitToMweka,
      mwekaToGate,
    ],
  },
  {
    slug: 'kilimanjaro-rongai-route-7-days',
    title: 'Kilimanjaro Rongai Route, 7 days',
    serviceLine: 'KILIMANJARO',
    category: 'rongai-route',
    summary: 'The northern approach from near the Kenyan border: drier, quieter and gentler underfoot, with a night beneath the spires of Mawenzi.',
    description: paragraphs(
      'Rongai is the only route that starts on the northern side of Kilimanjaro. That side lies in the rain shadow, so it is a good choice in the wetter months, and it sees far fewer people than the southern trails. The gradient is steady rather than steep.',
      'This seven-day version takes the longer line east to Mawenzi Tarn, a small lake under the cliffs of Mawenzi, which adds valuable time at altitude. From there you cross the high desert of the Saddle to Kibo and climb to the rim at Gilman\'s Point. You come down the Marangu route on the other side, so you see two faces of the mountain. Nights are in tents.',
      KILI_NOTE,
    ),
    highlights: [
      'A quiet start on the dry northern side',
      'Views north over the plains of Kenya',
      'Camp at Mawenzi Tarn, 4,315 m',
      'Crossing the Saddle between Mawenzi and Kibo',
      'Summit attempt via Gilman\'s Point to Uhuru Peak, 5,895 m',
      'Descent by a different route, through Marangu',
    ],
    durationDays: 7,
    durationNights: 6,
    difficulty: 'CHALLENGING',
    routeName: 'Rongai',
    travelStyles: ['PRIVATE', 'GROUP'],
    accommodationTiers: ['STANDARD'],
    minTravelers: 1,
    startLocation: 'Moshi',
    endLocation: 'Moshi',
    included: KILI_INCLUDED,
    excluded: KILI_EXCLUDED,
    destinations: ['mount-kilimanjaro'],
    hero: 'kili-forest',
    gallery: ['kili-zebras', 'kili-trail', 'kili-camp-tent', 'kili-peak'],
    seoTitle: 'Kilimanjaro Rongai Route 7 days',
    seoDescription: 'Climb Kilimanjaro from the north on the 7-day Rongai route via Mawenzi Tarn: itinerary, camps, altitudes and what is included.',
    itinerary: [
      {
        title: 'Moshi to Nalemoru Gate and Simba Camp',
        description:
          'The drive takes you around the eastern side of the mountain to the village of Nalemoru, close to the Kenyan border. After registration the path leads through maize and potato fields into pine plantation and then natural forest, climbing gently to the first camp at the edge of the moorland.',
        activities: ['Drive around the mountain', 'Registration at Nalemoru Gate', 'Walk through farmland and forest'],
        locations: ['Moshi', 'Nalemoru (Rongai) Gate (1,950 m)', 'Simba Camp (2,600 m)'],
        accommodation: 'Simba Camp, 2,600 m (tents)',
        meals: 'Lunch, dinner',
        travelTime: '3 to 4 hours by road, then 3 to 4 hours walking, about 7 km',
      },
      {
        title: 'Simba Camp to Second Cave Camp',
        description:
          'A steady climb through open moorland. Behind you the plains of Kenya stretch away to the north, and ahead the ice of Kibo\'s eastern rim comes into view. Camp is beside a lava cave.',
        activities: ['Moorland walk', 'Views north into Kenya'],
        locations: ['Simba Camp (2,600 m)', 'Second Cave Camp (3,450 m)'],
        accommodation: 'Second Cave Camp, 3,450 m (tents)',
        meals: 'Breakfast, lunch, dinner',
        travelTime: '3 to 4 hours walking, about 6 km',
      },
      {
        title: 'Second Cave Camp to Kikelewa Camp',
        description:
          'The trail leaves the main path and heads south-east across the moorland towards the jagged peaks of Mawenzi. It is a short day with little height gain, on purpose. Kikelewa sits in a sheltered valley dotted with giant groundsels.',
        activities: ['Traverse towards Mawenzi', 'Afternoon rest'],
        locations: ['Second Cave Camp (3,450 m)', 'Kikelewa Camp (3,600 m)'],
        accommodation: 'Kikelewa Camp, 3,600 m (tents)',
        meals: 'Breakfast, lunch, dinner',
        travelTime: '3 to 4 hours walking, about 6 km',
      },
      {
        title: 'Kikelewa Camp to Mawenzi Tarn',
        description:
          'A short, steep climb up grassy slopes takes you out of the vegetation and into a rocky cirque directly below the towers of Mawenzi. The camp beside the small tarn is one of the most striking on the mountain. In the afternoon you take a walk higher up the ridge and come back down to sleep.',
        activities: ['Steep climb to the tarn', 'Afternoon acclimatisation walk on the ridge'],
        locations: ['Kikelewa Camp (3,600 m)', 'Mawenzi Tarn (4,315 m)'],
        accommodation: 'Mawenzi Tarn Camp, 4,315 m (tents)',
        meals: 'Breakfast, lunch, dinner',
        travelTime: '3 to 4 hours walking, about 4 km',
      },
      {
        title: 'Mawenzi Tarn to Kibo Hut',
        description:
          'You cross the Saddle, a broad, bare stretch of high desert between Mawenzi and Kibo. The walking is easy but the air is thin and the camp never seems to get closer. At Kibo you eat early, lay out your summit clothes and rest until the wake-up call before midnight.',
        activities: ['Cross the Saddle', 'Summit briefing and kit check', 'Early dinner and rest'],
        locations: ['Mawenzi Tarn (4,315 m)', 'The Saddle', 'Kibo Hut (4,700 m)'],
        accommodation: 'Kibo Camp, 4,700 m (tents)',
        meals: 'Breakfast, lunch, dinner',
        travelTime: '5 to 6 hours walking, about 9 km',
      },
      {
        title: 'Summit night: Kibo to Uhuru Peak, then down to Horombo',
        description:
          'You start around midnight and climb steep switchbacks of scree by head torch, past Hans Meyer Cave, to reach the crater rim at Gilman\'s Point near dawn. From there the path follows the rim past Stella Point to Uhuru Peak, 5,895 m. The descent returns to Kibo for a rest and something to eat, then crosses the Saddle again and drops to Horombo on the Marangu side.',
        activities: ['Midnight start for the summit', 'Sunrise near Gilman\'s Point', 'Uhuru Peak', 'Long descent to Horombo'],
        locations: ['Kibo Hut (4,700 m)', 'Gilman\'s Point (5,685 m)', 'Uhuru Peak (5,895 m)', 'Horombo (3,720 m)'],
        accommodation: 'Horombo Camp, 3,720 m (tents)',
        meals: 'Breakfast, lunch, dinner',
        travelTime: '12 to 15 hours walking in total: about 6 km up and 16 km down',
      },
      {
        title: 'Horombo to Marangu Gate, and back to Moshi',
        description:
          'A long but easy walk down through moorland and then rainforest, past Mandara Hut, to Marangu Gate. You sign out, collect your certificate if you reached the rim or the summit, say goodbye to the crew and drive back to Moshi.',
        activities: ['Descent through moorland and rainforest', 'Sign out and collect certificates', 'Transfer to Moshi'],
        locations: ['Horombo (3,720 m)', 'Mandara Hut (2,720 m)', 'Marangu Gate (1,860 m)', 'Moshi'],
        meals: 'Breakfast',
        travelTime: '5 to 7 hours walking, about 20 km, then about 1 hour by road',
      },
    ],
  },

  // ── Safaris ──
  {
    slug: 'tarangire-ngorongoro-safari-3-days',
    title: 'Tarangire & Ngorongoro Safari, 3 days',
    serviceLine: 'SAFARI',
    category: 'private-safaris',
    summary: 'Elephants and baobabs in Tarangire, then a morning on the floor of Ngorongoro Crater. A short safari that fits around a climb or a business trip.',
    description: paragraphs(
      'Three days is enough for two very different places. Tarangire is river and baobab country, at its best in the dry season when elephants gather along the water. Ngorongoro is a volcanic crater whose floor holds lion, buffalo, hippo and, with luck, black rhino.',
      'The drives between them are short, so most of your time is spent looking at wildlife rather than at the road. This works well as a first taste of safari, or added to the end of a Kilimanjaro climb.',
      'It can be run from Moshi or Arusha, as a private trip on any date. Where you stay is up to you, from simple lodges to high-end camps; we suggest places once we know your budget.',
    ),
    highlights: [
      'Afternoon and morning game drives in Tarangire',
      'Elephant herds along the Tarangire River',
      'Descent into Ngorongoro Crater',
      'A chance of seeing black rhino',
      'Short drives between the parks',
    ],
    durationDays: 3,
    durationNights: 2,
    travelStyles: ['PRIVATE', 'GROUP'],
    accommodationTiers: ['BUDGET', 'STANDARD', 'MID_RANGE', 'LUXURY'],
    minTravelers: 1,
    startLocation: 'Moshi or Arusha',
    endLocation: 'Moshi or Arusha',
    included: SAFARI_INCLUDED,
    excluded: SAFARI_EXCLUDED,
    destinations: ['tarangire-national-park', 'ngorongoro-crater'],
    hero: 'elephants-river',
    gallery: ['ngorongoro-view', 'rhinos', 'giraffe-golden', 'safari-vehicle-road'],
    seoTitle: '3-day Tarangire and Ngorongoro safari',
    seoDescription: 'A 3-day safari from Moshi or Arusha to Tarangire National Park and Ngorongoro Crater. Day-by-day itinerary and what is included.',
    itinerary: [
      {
        title: 'Moshi or Arusha to Tarangire National Park',
        description:
          'Your guide collects you after breakfast and drives west across the Maasai Steppe. You reach Tarangire around midday, raise the roof and spend the afternoon along the river, where elephants, giraffe, zebra and impala come to drink. The night is spent close to the park.',
        activities: ['Morning drive across the Maasai Steppe', 'Picnic lunch in the park', 'Afternoon game drive along the Tarangire River'],
        locations: ['Moshi or Arusha', 'Tarangire National Park'],
        accommodation: SAFARI_STAY('near Tarangire'),
        meals: 'Lunch, dinner',
        travelTime: 'About 2 hours by road from Arusha, about 4 from Moshi',
      },
      {
        title: 'Tarangire morning game drive, then to Karatu',
        description:
          'Early morning is when the cats are most active, so you go back into the park at first light. Later you leave Tarangire and drive up the Rift Valley escarpment, past Lake Manyara, into the farmland around Karatu on the slopes below Ngorongoro.',
        activities: ['Early morning game drive', 'Drive up the Rift Valley escarpment', 'Free late afternoon at the lodge'],
        locations: ['Tarangire National Park', 'Mto wa Mbu', 'Karatu'],
        accommodation: SAFARI_STAY('in the Karatu area'),
        meals: 'Breakfast, lunch, dinner',
        travelTime: 'About 2 hours by road',
      },
      {
        title: 'Ngorongoro Crater, and back to Moshi or Arusha',
        description:
          'You leave before dawn to be among the first vehicles down the steep road into the crater. The morning is spent on the crater floor, with a picnic lunch by the hippo pool. In the early afternoon you climb back to the rim and drive back, arriving in the evening.',
        activities: ['Dawn descent into the crater', 'Game drive on the crater floor', 'Picnic lunch by the hippo pool'],
        locations: ['Karatu', 'Ngorongoro Crater', 'Moshi or Arusha'],
        meals: 'Breakfast, lunch',
        travelTime: 'About 3 hours by road to Arusha after the crater, about 5 to Moshi',
      },
    ],
  },
  {
    slug: 'northern-circuit-safari-5-days',
    title: 'Northern Circuit Safari, 5 days',
    serviceLine: 'SAFARI',
    category: 'private-safaris',
    summary: 'Tarangire, two nights in the Serengeti and a morning in Ngorongoro Crater: the three best-known parks of the north in one loop.',
    description: paragraphs(
      'This is the route most people have in mind when they think of a Tanzania safari. It begins with the elephants of Tarangire, crosses the Ngorongoro highlands to the Serengeti for two nights on the plains, and finishes on the floor of Ngorongoro Crater.',
      'Five days keeps the pace reasonable. There is one long travel day into the Serengeti, which is itself a game drive for the last few hours, and a full day in the middle with nowhere to be but out with the animals.',
      'The trip runs privately on the dates you choose, from Moshi or Arusha, and can be matched to any level of comfort. If you have a sixth day, we would add it to the Serengeti.',
    ),
    highlights: [
      'Tarangire, Serengeti and Ngorongoro in one trip',
      'Two nights in the central Serengeti',
      'A full day of game drives on the plains',
      'Descent into Ngorongoro Crater',
      'Private vehicle and guide throughout',
    ],
    durationDays: 5,
    durationNights: 4,
    travelStyles: ['PRIVATE', 'GROUP'],
    accommodationTiers: ['BUDGET', 'STANDARD', 'MID_RANGE', 'LUXURY'],
    minTravelers: 1,
    startLocation: 'Moshi or Arusha',
    endLocation: 'Moshi or Arusha',
    included: SAFARI_INCLUDED,
    excluded: SAFARI_EXCLUDED,
    destinations: ['tarangire-national-park', 'serengeti-national-park', 'ngorongoro-crater'],
    hero: 'lionesses-grass',
    gallery: ['ngorongoro-view', 'elephants-sunset', 'zebras-plain', 'jeep-buffalo-herd', 'leopard-tree'],
    featured: true,
    seoTitle: '5-day Northern Circuit safari',
    seoDescription: 'A 5-day Tanzania safari to Tarangire, the Serengeti and Ngorongoro Crater. Full day-by-day itinerary, planned privately from Moshi or Arusha.',
    itinerary: [
      {
        title: 'Moshi or Arusha to Tarangire National Park',
        description:
          'After a morning pick-up you drive to Tarangire and spend the afternoon on a game drive among the baobabs and along the river. Elephants are the main event here, and in the dry season you rarely go long without seeing them. In the evening you continue to the Karatu area for the night.',
        activities: ['Picnic lunch in the park', 'Afternoon game drive in Tarangire', 'Evening drive up the escarpment'],
        locations: ['Moshi or Arusha', 'Tarangire National Park', 'Karatu'],
        accommodation: SAFARI_STAY('in the Karatu area'),
        meals: 'Lunch, dinner',
        travelTime: 'About 2 hours by road from Arusha to Tarangire, then about 1.5 hours to Karatu',
      },
      {
        title: 'Karatu to the Serengeti',
        description:
          'You climb through cloud forest to the rim of Ngorongoro Crater and stop at the viewpoint, then descend the far side onto the open plains. The landscape widens until there is nothing but grass and sky. You enter the Serengeti at Naabi Hill and game drive all the way to the Seronera area in the centre of the park.',
        activities: ['Crater rim viewpoint', 'Drive across the Ngorongoro highlands', 'Game drive from Naabi Hill to Seronera'],
        locations: ['Karatu', 'Ngorongoro Conservation Area', 'Naabi Hill', 'Central Serengeti'],
        accommodation: SAFARI_STAY('in the central Serengeti'),
        meals: 'Breakfast, lunch, dinner',
        travelTime: '5 to 6 hours by road, the last part as a game drive',
      },
      {
        title: 'Full day in the Serengeti',
        description:
          'A whole day on the plains. You can go out early, come back for lunch and rest through the heat before an afternoon drive, or take a picnic and stay out all day. The Seronera valley has water all year and is one of the most reliable places to find lion and leopard, with cheetah on the open ground beyond. Your guide decides where to go based on what has been seen that week.',
        activities: ['Morning and afternoon game drives', 'Optional picnic lunch in the bush', 'Optional sunrise balloon flight, booked in advance'],
        locations: ['Seronera valley', 'Central Serengeti'],
        accommodation: SAFARI_STAY('in the central Serengeti'),
        meals: 'Breakfast, lunch, dinner',
      },
      {
        title: 'Serengeti to the Ngorongoro highlands',
        description:
          'One more early game drive, then you turn south-east and drive back across the plains with a picnic lunch on the way. By late afternoon you are back in the cool air of the highlands, ready for an early start in the morning.',
        activities: ['Early morning game drive', 'Game drive out of the park', 'Optional stop at Olduvai Gorge'],
        locations: ['Central Serengeti', 'Naabi Hill', 'Ngorongoro highlands or Karatu'],
        accommodation: SAFARI_STAY('on the crater rim or in the Karatu area'),
        meals: 'Breakfast, lunch, dinner',
        travelTime: '5 to 6 hours by road, including game viewing',
      },
      {
        title: 'Ngorongoro Crater, and back to Moshi or Arusha',
        description:
          'You drive down into the crater at first light. The floor is compact enough to cover well in a morning: open grassland with lion and hyena, the soda lake, the swamps where hippo lie, and the forest where old elephant bulls feed. After a picnic lunch you climb out and return, arriving in the evening.',
        activities: ['Dawn descent into the crater', 'Game drive on the crater floor', 'Picnic lunch'],
        locations: ['Ngorongoro Crater', 'Karatu', 'Moshi or Arusha'],
        meals: 'Breakfast, lunch',
        travelTime: 'About 3 hours by road to Arusha after the crater, about 5 to Moshi',
      },
    ],
  },
  {
    slug: 'serengeti-great-migration-safari-7-days',
    title: 'Serengeti Great Migration Safari, 7 days',
    serviceLine: 'SAFARI',
    category: 'great-migration-safaris',
    summary: 'A week built around the wildebeest herds, with three nights in whichever part of the Serengeti they are expected in the month you travel.',
    description: paragraphs(
      'The migration is not an event with a date. It is more than a million wildebeest and zebra walking a year-long loop after the rain, and where they are depends on the month and on the weather that year. So this itinerary is a frame, and we set the Serengeti nights in the right area for your dates.',
      'As a rough guide: from January to March the herds are on the short-grass plains around Ndutu in the south, where the calves are born. In April and May they move through the centre and west. In June and July they are in the Western Corridor and heading north, and from about July to October they are in the far north, crossing the Mara River back and forth. In November they come south again.',
      'Nobody can promise a river crossing or a particular sighting, and we will not. What we can do is put you in the right region with enough days to give you a real chance. The trip starts with Tarangire and ends in Ngorongoro Crater, so you see more than the plains.',
    ),
    highlights: [
      'Four nights in the Serengeti, three of them placed for the migration',
      'Calving season in the south, or river crossings in the north, depending on your dates',
      'Tarangire\'s elephants on the first day',
      'Descent into Ngorongoro Crater',
      'Private vehicle and guide throughout',
    ],
    durationDays: 7,
    durationNights: 6,
    travelStyles: ['PRIVATE'],
    accommodationTiers: ['STANDARD', 'MID_RANGE', 'LUXURY'],
    minTravelers: 1,
    startLocation: 'Moshi or Arusha',
    endLocation: 'Moshi or Arusha',
    included: SAFARI_INCLUDED,
    excluded: SAFARI_EXCLUDED,
    destinations: ['tarangire-national-park', 'serengeti-national-park', 'ngorongoro-crater'],
    hero: 'wildebeest-crossing',
    gallery: ['lion-pride', 'serengeti-acacia-sunset', 'zebras-plain', 'safari-vehicle-grass', 'ngorongoro-view'],
    featured: true,
    seoTitle: '7-day Serengeti Great Migration safari',
    seoDescription: 'A 7-day Great Migration safari with the Serengeti nights placed where the herds are expected in your month. Itinerary and honest guidance on timing.',
    itinerary: [
      {
        title: 'Moshi or Arusha to Tarangire National Park',
        description:
          'A morning drive to Tarangire and an afternoon among its baobabs and elephant herds. It is a gentle first day that gets you used to the vehicle and to looking for animals. You sleep in the Karatu area, part of the way towards the Serengeti.',
        activities: ['Picnic lunch in the park', 'Afternoon game drive in Tarangire'],
        locations: ['Moshi or Arusha', 'Tarangire National Park', 'Karatu'],
        accommodation: SAFARI_STAY('in the Karatu area'),
        meals: 'Lunch, dinner',
        travelTime: 'About 2 hours by road from Arusha to Tarangire, then about 1.5 hours to Karatu',
      },
      {
        title: 'Karatu to the central Serengeti',
        description:
          'Up over the Ngorongoro highlands, with a stop at the crater viewpoint, and down onto the plains. From December to March you may meet the herds on this drive. You enter the park at Naabi Hill and game drive to the Seronera area for the night.',
        activities: ['Crater rim viewpoint', 'Game drive from Naabi Hill to Seronera'],
        locations: ['Karatu', 'Ngorongoro Conservation Area', 'Central Serengeti'],
        accommodation: SAFARI_STAY('in the central Serengeti'),
        meals: 'Breakfast, lunch, dinner',
        travelTime: '5 to 6 hours by road, the last part as a game drive',
      },
      {
        title: 'Into migration country',
        description:
          'After a morning around Seronera, known for its lions and leopards, you drive towards the herds. From about July to October that means a long, rewarding drive north towards the Mara River. From December to March it is a shorter drive south to the plains around Ndutu. In other months the herds are often within reach of the centre or in the Western Corridor, and we choose the camp accordingly.',
        activities: ['Morning game drive in the Seronera valley', 'Game drive to the migration area'],
        locations: ['Central Serengeti', 'Northern Serengeti or Ndutu plains, by season'],
        accommodation: SAFARI_STAY('in the migration area for your dates'),
        meals: 'Breakfast, lunch, dinner',
        travelTime: '3 to 6 hours of driving and game viewing, depending on the season',
      },
      {
        title: 'A full day with the herds',
        description:
          'A whole day in the area where the wildebeest are gathered. In the north, your guide may wait near the river where a herd is building up, since a crossing can take hours to begin or may not happen at all. In the south, the short grass is full of newborn calves and the predators that follow them.',
        activities: ['Full-day game drive with picnic lunch', 'Time at the river or on the calving plains, by season'],
        locations: ['Northern Serengeti or Ndutu plains, by season'],
        accommodation: SAFARI_STAY('in the migration area for your dates'),
        meals: 'Breakfast, lunch, dinner',
      },
      {
        title: 'A second full day with the herds',
        description:
          'The second day is what turns a glimpse into an experience. It gives you another chance at whatever you missed and time to simply stop and watch. You can take the day in two halves with a rest at camp in the heat, or stay out with a picnic.',
        activities: ['Morning and afternoon game drives', 'Optional sunrise balloon flight where available, booked in advance'],
        locations: ['Northern Serengeti or Ndutu plains, by season'],
        accommodation: SAFARI_STAY('in the migration area for your dates'),
        meals: 'Breakfast, lunch, dinner',
      },
      {
        title: 'Serengeti to the Ngorongoro highlands',
        description:
          'You leave the herds and game drive back through the park and across the plains to the Ngorongoro highlands. From the far north this is a full day on the road, and some travellers choose to fly this leg instead; ask us and we will quote for it.',
        activities: ['Game drive out of the Serengeti', 'Optional stop at Olduvai Gorge'],
        locations: ['Serengeti National Park', 'Naabi Hill', 'Ngorongoro highlands or Karatu'],
        accommodation: SAFARI_STAY('on the crater rim or in the Karatu area'),
        meals: 'Breakfast, lunch, dinner',
        travelTime: '5 to 9 hours by road depending on where you start',
      },
      {
        title: 'Ngorongoro Crater, and back to Moshi or Arusha',
        description:
          'A dawn descent into the crater for a last morning of game viewing, with a good chance of lion, buffalo, hippo and perhaps black rhino. After a picnic lunch on the crater floor you drive back, arriving in the evening.',
        activities: ['Dawn descent into the crater', 'Game drive on the crater floor', 'Picnic lunch'],
        locations: ['Ngorongoro Crater', 'Karatu', 'Moshi or Arusha'],
        meals: 'Breakfast, lunch',
        travelTime: 'About 3 hours by road to Arusha after the crater, about 5 to Moshi',
      },
    ],
  },
  {
    slug: 'family-safari-6-days',
    title: 'Family Safari, 6 days',
    serviceLine: 'SAFARI',
    category: 'family-safaris',
    summary: 'Tarangire, Lake Manyara and Ngorongoro at a pace that works for children: short drives, only two places to unpack, and time out of the vehicle.',
    description: paragraphs(
      'Long days in a vehicle are the thing most likely to spoil a safari for children. This route keeps every drive between stops to about two hours and uses only two bases, so nobody is packing a bag every morning.',
      'The three parks are close together and each is different: elephants and baobabs in Tarangire, forest and monkeys at Lake Manyara, and the crater at Ngorongoro, where so many animals live in one place that even young children stay interested. Between game drives there is a village walk in Mto wa Mbu and a morning on a coffee farm.',
      'We have left the Serengeti out on purpose because of the distance. If your children are older and happy on longer drives, we can add two or three nights there. Tell us their ages and we will suggest places to stay that have family rooms and, where possible, a pool.',
    ),
    highlights: [
      'No drive between stops longer than about two hours',
      'Only two bases: two nights near Tarangire and three in Karatu',
      'A village walk and local lunch in Mto wa Mbu',
      'A coffee farm visit near Karatu',
      'Ngorongoro Crater game drive',
      'Private vehicle, so you can stop whenever you need to',
    ],
    durationDays: 6,
    durationNights: 5,
    travelStyles: ['PRIVATE'],
    accommodationTiers: ['STANDARD', 'MID_RANGE', 'LUXURY'],
    minTravelers: 2,
    startLocation: 'Moshi or Arusha',
    endLocation: 'Moshi or Arusha',
    included: [...SAFARI_INCLUDED, 'Guided village walk and local lunch in Mto wa Mbu', 'Coffee farm visit near Karatu'],
    excluded: SAFARI_EXCLUDED,
    destinations: ['tarangire-national-park', 'lake-manyara', 'ngorongoro-crater'],
    hero: 'giraffe-golden',
    gallery: ['elephant-drinking', 'manyara-lake', 'flamingos', 'zebras-plain', 'safari-vehicle-road'],
    seoTitle: '6-day family safari in Tanzania',
    seoDescription: 'A 6-day family safari to Tarangire, Lake Manyara and Ngorongoro Crater with short drives and only two bases. Full itinerary.',
    itinerary: [
      {
        title: 'Moshi or Arusha to Tarangire',
        description:
          'A relaxed start. You drive to Tarangire, check in and have lunch at the lodge, then go out for a first game drive in the cooler late afternoon, when elephants come down to the river.',
        activities: ['Lunch at the lodge', 'Late afternoon game drive'],
        locations: ['Moshi or Arusha', 'Tarangire National Park'],
        accommodation: SAFARI_STAY('near Tarangire'),
        meals: 'Lunch, dinner',
        travelTime: 'About 2 hours by road from Arusha, about 4 from Moshi',
      },
      {
        title: 'A day in Tarangire',
        description:
          'A morning game drive while the animals are active, back to the lodge for lunch and a few hours\' rest, then out again before sunset. Children usually enjoy keeping a checklist; your guide will help them tell a waterbuck from an impala.',
        activities: ['Morning game drive', 'Rest at the lodge in the middle of the day', 'Afternoon game drive'],
        locations: ['Tarangire National Park'],
        accommodation: SAFARI_STAY('near Tarangire'),
        meals: 'Breakfast, lunch, dinner',
      },
      {
        title: 'Mto wa Mbu village and on to Karatu',
        description:
          'A short drive to Mto wa Mbu, a farming town at the foot of the Rift Valley wall. A local guide walks you through banana groves and rice fields, past woodcarvers and a small market, and lunch is home cooking served in a family compound. In the afternoon you drive up the escarpment to Karatu.',
        activities: ['Guided village walk', 'Local lunch in the village', 'Drive up the Rift Valley escarpment'],
        locations: ['Tarangire', 'Mto wa Mbu', 'Karatu'],
        accommodation: SAFARI_STAY('in the Karatu area'),
        meals: 'Breakfast, lunch, dinner',
        travelTime: 'About 1.5 hours to Mto wa Mbu, then about 45 minutes to Karatu',
      },
      {
        title: 'Lake Manyara National Park',
        description:
          'You drive back down the escarpment for a half-day game drive at Lake Manyara. The forest near the gate is full of baboons and blue monkeys, and the lake shore has hippos and a great many birds. You are back at the lodge by mid-afternoon.',
        activities: ['Half-day game drive', 'Picnic lunch in the park', 'Free afternoon at the lodge'],
        locations: ['Karatu', 'Lake Manyara National Park'],
        accommodation: SAFARI_STAY('in the Karatu area'),
        meals: 'Breakfast, lunch, dinner',
        travelTime: 'About 45 minutes by road each way',
      },
      {
        title: 'Coffee farm morning and a free afternoon',
        description:
          'The hills around Karatu grow some of Tanzania\'s best coffee. A morning walk on a working farm follows the bean from tree to cup, and children can try picking and hand-grinding. The afternoon is kept free on purpose, before tomorrow\'s early start.',
        activities: ['Coffee farm walk and tasting', 'Free afternoon'],
        locations: ['Karatu'],
        accommodation: SAFARI_STAY('in the Karatu area'),
        meals: 'Breakfast, lunch, dinner',
      },
      {
        title: 'Ngorongoro Crater, and back to Moshi or Arusha',
        description:
          'An early breakfast and a drive up to the crater rim and down the steep road to the floor. In a few hours you can expect zebra, wildebeest, buffalo, hippo and, quite often, lions close to the track. After a picnic lunch you climb out and drive back.',
        activities: ['Morning descent into the crater', 'Game drive on the crater floor', 'Picnic lunch'],
        locations: ['Karatu', 'Ngorongoro Crater', 'Moshi or Arusha'],
        meals: 'Breakfast, lunch',
        travelTime: 'About 3 hours by road to Arusha after the crater, about 5 to Moshi',
      },
    ],
  },
  {
    slug: 'serengeti-fly-in-safari-4-days',
    title: 'Serengeti Fly-in Safari, 4 days',
    serviceLine: 'SAFARI',
    category: 'fly-in-safaris',
    summary: 'A light-aircraft flight straight to the Serengeti and three nights in one camp, with every game drive in an open-sided or pop-roof vehicle.',
    description: paragraphs(
      'Driving to the Serengeti takes most of a day in each direction. Flying takes about an hour, and you see the Rift Valley, the crater highlands and the plains from the air on the way.',
      'This trip puts you in the park by late morning on the first day and keeps you there until the last. Three nights in one place means unpacking once and getting to know an area properly with the same guide. It is a good fit if you are short of time, do not enjoy long road journeys, or are joining from Zanzibar.',
      'Flights are on scheduled light aircraft, which have a strict baggage allowance and require soft bags; we send the details with your quote. Which airstrip you fly to depends on the season and the camp we agree on.',
    ),
    highlights: [
      'About an hour by air instead of a day by road',
      'Three nights in one Serengeti camp',
      'Morning and afternoon game drives every day',
      'Views of the Rift Valley and crater highlands from the air',
      'Can start from Arusha, Kilimanjaro or Zanzibar',
    ],
    durationDays: 4,
    durationNights: 3,
    travelStyles: ['PRIVATE'],
    accommodationTiers: ['MID_RANGE', 'LUXURY'],
    minTravelers: 1,
    startLocation: 'Arusha',
    endLocation: 'Arusha',
    included: [
      'Scheduled light-aircraft flights between Arusha and the Serengeti',
      'Transfers between the airstrip and your camp',
      'Game drives with a professional guide',
      'Serengeti National Park entry fees',
      'Accommodation and meals as described in the itinerary',
      'Drinking water during game drives',
    ],
    excluded: [
      'International flights',
      'Tanzania visa',
      'Travel insurance',
      'Tips for your guide and camp staff',
      'Drinks at camp, unless stated',
      'Balloon flight',
      'Excess baggage on the light aircraft',
      'Personal expenses',
    ],
    destinations: ['serengeti-national-park'],
    hero: 'serengeti-acacia-sunset',
    gallery: ['leopard-tree', 'lion-pride', 'giraffes-balloon', 'jeep-buffalo-herd'],
    seoTitle: '4-day Serengeti fly-in safari',
    seoDescription: 'Fly to the Serengeti from Arusha for a 4-day safari with three nights in one camp. Itinerary, inclusions and baggage notes.',
    itinerary: [
      {
        title: 'Fly from Arusha to the Serengeti',
        description:
          'A morning flight from Arusha takes you over the Rift Valley and the Ngorongoro highlands to an airstrip in the Serengeti, where your guide is waiting with the vehicle. The drive to camp is your first game drive. After lunch and a rest you go out again until sunset.',
        activities: ['Scenic light-aircraft flight', 'Game drive from the airstrip to camp', 'Afternoon game drive'],
        locations: ['Arusha', 'Serengeti National Park'],
        accommodation: 'Tented camp or lodge in the Serengeti, chosen to match your comfort level',
        meals: 'Lunch, dinner',
        travelTime: 'About 1 hour by air, sometimes with stops at other airstrips',
      },
      {
        title: 'Full day in the Serengeti',
        description:
          'Out at first light, when the cats are still moving and the light is soft. You can return to camp for a late breakfast and rest through the heat, or take breakfast and lunch with you and stay out. Your guide knows where the lion prides have been and which trees the leopards favour.',
        activities: ['Dawn game drive', 'Afternoon game drive', 'Sundowner in the bush where park rules allow'],
        locations: ['Serengeti National Park'],
        accommodation: 'Tented camp or lodge in the Serengeti, chosen to match your comfort level',
        meals: 'Breakfast, lunch, dinner',
      },
      {
        title: 'A second full day in the Serengeti',
        description:
          'A day to go further, or slower. Some people use it for a sunrise balloon flight followed by a game drive. Others ask the guide to head for a different part of the park, or to spend a morning with one pride and see what happens.',
        activities: ['Morning and afternoon game drives', 'Optional sunrise balloon flight, booked in advance'],
        locations: ['Serengeti National Park'],
        accommodation: 'Tented camp or lodge in the Serengeti, chosen to match your comfort level',
        meals: 'Breakfast, lunch, dinner',
      },
      {
        title: 'Morning game drive and flight back to Arusha',
        description:
          'A last early drive, timed to end at the airstrip for your flight. You are back in Arusha around the middle of the day, in time for an onward flight home or to Zanzibar. We check connection times with you before booking.',
        activities: ['Early morning game drive', 'Flight to Arusha'],
        locations: ['Serengeti National Park', 'Arusha'],
        meals: 'Breakfast',
        travelTime: 'About 1 hour by air, sometimes with stops at other airstrips',
      },
    ],
  },

  // ── Zanzibar ──
  {
    slug: 'zanzibar-beach-holiday-5-days',
    title: 'Zanzibar Beach Holiday, 5 days',
    serviceLine: 'ZANZIBAR',
    category: 'zanzibar-beach-holidays',
    summary: 'Four nights by the Indian Ocean with Stone Town, a spice farm and Jozani Forest arranged for you, and plenty of time left to do nothing.',
    description: paragraphs(
      'Most people come to Zanzibar to rest, and this plan respects that. Two half-day outings show you the island beyond the beach: the old trading port of Stone Town with a spice farm on the way, and the red colobus monkeys of Jozani Forest. The rest of the time is yours.',
      'Where you stay shapes the holiday. The north, around Nungwi and Kendwa, has swimming at any tide and livelier evenings. The east coast, around Paje and Jambiani, is quieter, with a wide lagoon that empties at low tide and steady wind for kitesurfing. Tell us what you like and we will suggest a coast and a hotel.',
      'It works on its own or after a safari or Kilimanjaro climb. Flights to Zanzibar from Arusha or Kilimanjaro airport can be added to your quote.',
    ),
    highlights: [
      'Four nights on the north or east coast',
      'Guided walk through Stone Town',
      'Spice farm tour and tasting',
      'Jozani Forest and its red colobus monkeys',
      'A completely free day',
      'Airport transfers arranged',
    ],
    durationDays: 5,
    durationNights: 4,
    travelStyles: ['PRIVATE'],
    accommodationTiers: ['STANDARD', 'MID_RANGE', 'LUXURY'],
    minTravelers: 1,
    startLocation: 'Zanzibar airport or ferry port',
    endLocation: 'Zanzibar airport or ferry port',
    included: [
      'Four nights in a beach hotel with breakfast',
      'Private transfers between the airport or port and your hotel',
      'Stone Town walking tour with a local guide',
      'Spice farm tour',
      'Jozani Forest visit, with entry fee and guide',
    ],
    excluded: [
      'Flights to and from Zanzibar',
      'Tanzania visa and any Zanzibar entry requirements',
      'Travel insurance',
      'Lunches and dinners, unless your hotel plan includes them',
      'Optional boat trips, snorkeling and diving',
      'Tips and personal expenses',
    ],
    destinations: ['zanzibar'],
    hero: 'zanzibar-beach-palms',
    gallery: ['stone-town-alley', 'zanzibar-turquoise', 'dhow-sunset', 'sea-turtle'],
    featured: true,
    seoTitle: '5-day Zanzibar beach holiday',
    seoDescription: 'A 5-day Zanzibar beach holiday with Stone Town, a spice farm and Jozani Forest included. Which coast to choose and a day-by-day plan.',
    itinerary: [
      {
        title: 'Arrival in Zanzibar',
        description:
          'A driver meets you at the airport or the ferry port and takes you across the island to your hotel. The rest of the day is free: a swim, a walk along the sand, and dinner with your feet near the water.',
        activities: ['Meet and greet on arrival', 'Transfer to the beach', 'Free afternoon'],
        locations: ['Zanzibar airport or port', 'Beach hotel'],
        accommodation: 'Beach hotel on the north or east coast, chosen to match your comfort level',
        travelTime: 'About 1 to 1.5 hours by road, depending on the coast',
      },
      {
        title: 'Spice farm and Stone Town',
        description:
          'In the morning you visit a spice farm in the centre of the island, where a guide shows you clove, nutmeg, cinnamon, vanilla and pepper growing and you taste fruit in season. Then on to Stone Town for a walk through its lanes: the old fort, the carved doors, Darajani market and the site of the former slave market. You are back at the beach by late afternoon.',
        activities: ['Spice farm tour and tasting', 'Guided walk through Stone Town', 'Free time for lunch in town'],
        locations: ['Spice farm', 'Stone Town'],
        accommodation: 'Beach hotel on the north or east coast, chosen to match your comfort level',
        meals: 'Breakfast',
        travelTime: 'About 1 to 1.5 hours by road each way',
      },
      {
        title: 'A free day by the sea',
        description:
          'Nothing is planned. If you want to be on the water, we can arrange a snorkeling trip to Mnemba Atoll, a dhow cruise at sunset or a diving day in advance. If you want a sunbed and a book, that is a good plan too.',
        activities: ['Free day', 'Optional snorkeling trip or sunset dhow cruise'],
        locations: ['Beach hotel'],
        accommodation: 'Beach hotel on the north or east coast, chosen to match your comfort level',
        meals: 'Breakfast',
      },
      {
        title: 'Jozani Forest and an afternoon on the beach',
        description:
          'A morning visit to Jozani, the island\'s only national park. A ranger leads you through the forest to find Zanzibar red colobus monkeys, which live nowhere else, and along a boardwalk through the mangroves. You are back for lunch and a last full afternoon by the sea.',
        activities: ['Guided forest walk', 'Mangrove boardwalk', 'Free afternoon'],
        locations: ['Jozani Chwaka Bay National Park', 'Beach hotel'],
        accommodation: 'Beach hotel on the north or east coast, chosen to match your comfort level',
        meals: 'Breakfast',
        travelTime: 'About 30 minutes to 1.5 hours by road each way, depending on the coast',
      },
      {
        title: 'Departure',
        description:
          'A final swim if your flight allows, then your driver takes you back to the airport or port. If you leave late, we can arrange a day room or a few hours in Stone Town on the way.',
        activities: ['Transfer to the airport or port'],
        locations: ['Beach hotel', 'Zanzibar airport or port'],
        meals: 'Breakfast',
        travelTime: 'About 1 to 1.5 hours by road',
      },
    ],
  },
  {
    slug: 'zanzibar-honeymoon-escape-4-days',
    title: 'Zanzibar Honeymoon Escape, 4 days',
    serviceLine: 'ZANZIBAR',
    category: 'zanzibar-honeymoon',
    summary: 'Three nights for two on a quiet stretch of coast, with a private evening in Stone Town and a sunset under sail.',
    description: paragraphs(
      'After a wedding, or a week of early starts on safari, what most couples want is somewhere quiet where everything is taken care of. This is a short stay built around that idea: a small hotel on a calm beach, two unhurried outings, and nothing else on the timetable.',
      'One afternoon is spent in Stone Town with a guide to yourselves, ending as the light goes gold over the harbour. One evening you sail on a traditional dhow as the sun goes down. The remaining time is for the two of you.',
      'Let us know it is a honeymoon or an anniversary when you ask for a quote, and tell us what you enjoy. We will suggest hotels that suit couples and can add nights, a private dinner on the beach or a day on the water.',
    ),
    highlights: [
      'Three nights in a small beach hotel suited to couples',
      'Private guided walk through Stone Town',
      'Sunset cruise on a traditional dhow',
      'A free day to spend as you like',
      'Private transfers throughout',
    ],
    durationDays: 4,
    durationNights: 3,
    travelStyles: ['PRIVATE'],
    accommodationTiers: ['MID_RANGE', 'LUXURY'],
    minTravelers: 2,
    maxTravelers: 2,
    startLocation: 'Zanzibar airport or ferry port',
    endLocation: 'Zanzibar airport or ferry port',
    included: [
      'Three nights in a beach hotel with breakfast',
      'Private transfers between the airport or port and your hotel',
      'Private Stone Town walking tour with a local guide',
      'Sunset dhow cruise',
    ],
    excluded: [
      'Flights to and from Zanzibar',
      'Tanzania visa and any Zanzibar entry requirements',
      'Travel insurance',
      'Lunches and dinners, unless your hotel plan includes them',
      'Optional snorkeling, diving and spa treatments',
      'Tips and personal expenses',
    ],
    destinations: ['zanzibar'],
    hero: 'zanzibar-hammock',
    gallery: ['dhow-silhouette', 'zanzibar-aerial-boat', 'stone-town-aerial', 'zanzibar-turquoise'],
    seoTitle: '4-day Zanzibar honeymoon escape',
    seoDescription: 'A 4-day Zanzibar honeymoon: a quiet beach hotel, a private Stone Town walk and a sunset dhow cruise. Day-by-day plan for two.',
    itinerary: [
      {
        title: 'Arrival and a first evening by the sea',
        description:
          'Your driver meets you on arrival and takes you to your hotel. There is nothing to do today but settle in, swim and watch the light change over the water.',
        activities: ['Private transfer to the hotel', 'Free afternoon and evening'],
        locations: ['Zanzibar airport or port', 'Beach hotel'],
        accommodation: 'Small beach hotel, chosen to match your comfort level',
        travelTime: 'About 1 to 1.5 hours by road, depending on the coast',
      },
      {
        title: 'A slow morning, then Stone Town at golden hour',
        description:
          'The morning is free. After lunch a guide takes just the two of you through the lanes of Stone Town, past carved doors, spice stalls and old merchants\' houses, finishing on the seafront as the sun drops. Stay in town for dinner if you like; your driver will wait.',
        activities: ['Free morning', 'Private guided walk through Stone Town', 'Sunset on the seafront'],
        locations: ['Beach hotel', 'Stone Town'],
        accommodation: 'Small beach hotel, chosen to match your comfort level',
        meals: 'Breakfast',
        travelTime: 'About 1 to 1.5 hours by road each way',
      },
      {
        title: 'A free day and a sunset dhow cruise',
        description:
          'A day with no plan until late afternoon, when you board a wooden dhow and sail along the coast as the sun sets. If you would rather be in the water during the day, we can arrange snorkeling at Mnemba Atoll in the morning.',
        activities: ['Free day', 'Sunset dhow cruise', 'Optional morning snorkeling trip'],
        locations: ['Beach hotel', 'Zanzibar coast'],
        accommodation: 'Small beach hotel, chosen to match your comfort level',
        meals: 'Breakfast',
      },
      {
        title: 'Departure',
        description:
          'Breakfast, a last swim if there is time, and a private transfer back to the airport or port.',
        activities: ['Transfer to the airport or port'],
        locations: ['Beach hotel', 'Zanzibar airport or port'],
        meals: 'Breakfast',
        travelTime: 'About 1 to 1.5 hours by road',
      },
    ],
  },
  {
    slug: 'safari-and-zanzibar-8-days',
    title: 'Safari & Zanzibar, 8 days',
    serviceLine: 'ZANZIBAR',
    category: 'safari-beach-combo',
    summary: 'Five days through Tarangire, the Serengeti and Ngorongoro Crater, then a flight to Zanzibar for three nights by the sea.',
    description: paragraphs(
      'Bush first, beach second. It is the order that works: early mornings and dusty roads while you are fresh, then a few days of salt water and sleep before the flight home.',
      'The safari half covers the three main parks of the north with two nights in the Serengeti. From there you fly to Zanzibar, which takes about an hour and a half from Arusha. The island half includes a morning in Stone Town and at a spice farm, and is otherwise left open.',
      'Everything is private and can be adjusted. Common changes are an extra night in the Serengeti, an extra day on the beach, or flying out of the Serengeti directly to Zanzibar to save a day of driving.',
    ),
    highlights: [
      'Tarangire, Serengeti and Ngorongoro Crater',
      'Two nights in the central Serengeti',
      'Flight from the mainland to Zanzibar',
      'Three nights on the beach',
      'Stone Town and a spice farm with a local guide',
    ],
    durationDays: 8,
    durationNights: 7,
    travelStyles: ['PRIVATE'],
    accommodationTiers: ['STANDARD', 'MID_RANGE', 'LUXURY'],
    minTravelers: 1,
    startLocation: 'Moshi or Arusha',
    endLocation: 'Zanzibar airport',
    included: [
      ...SAFARI_INCLUDED.slice(0, 5),
      'Pick-up in Moshi or Arusha',
      'One-way flight from Arusha to Zanzibar',
      'Three nights in a Zanzibar beach hotel with breakfast',
      'Airport transfers in Zanzibar',
      'Stone Town walking tour and spice farm tour',
    ],
    excluded: [
      'International flights',
      'Tanzania visa and any Zanzibar entry requirements',
      'Travel insurance',
      'Lunches and dinners in Zanzibar, unless your hotel plan includes them',
      'Tips for guides, lodge and hotel staff',
      'Optional activities such as balloon flights, snorkeling and diving',
      'Drinks and personal expenses',
    ],
    destinations: ['tarangire-national-park', 'serengeti-national-park', 'ngorongoro-crater', 'zanzibar'],
    hero: 'elephants-sunset',
    gallery: ['lionesses-grass', 'ngorongoro-view', 'zanzibar-beach-palms', 'stone-town-aerial', 'dhow-sunset'],
    featured: true,
    seoTitle: '8-day safari and Zanzibar holiday',
    seoDescription: 'An 8-day Tanzania trip: Tarangire, Serengeti and Ngorongoro Crater on safari, then three nights on the beach in Zanzibar. Full itinerary.',
    itinerary: [
      {
        title: 'Moshi or Arusha to Tarangire National Park',
        description:
          'Your guide collects you in the morning for the drive to Tarangire. The afternoon is spent among baobabs and elephant herds along the river, before you continue to the Karatu area for the night.',
        activities: ['Picnic lunch in the park', 'Afternoon game drive in Tarangire'],
        locations: ['Moshi or Arusha', 'Tarangire National Park', 'Karatu'],
        accommodation: SAFARI_STAY('in the Karatu area'),
        meals: 'Lunch, dinner',
        travelTime: 'About 2 hours by road from Arusha to Tarangire, then about 1.5 hours to Karatu',
      },
      {
        title: 'Karatu to the Serengeti',
        description:
          'Over the Ngorongoro highlands, with a stop to look down into the crater, and out onto the plains. You enter the Serengeti at Naabi Hill and game drive to the Seronera area in the centre of the park.',
        activities: ['Crater rim viewpoint', 'Game drive from Naabi Hill to Seronera'],
        locations: ['Karatu', 'Ngorongoro Conservation Area', 'Central Serengeti'],
        accommodation: SAFARI_STAY('in the central Serengeti'),
        meals: 'Breakfast, lunch, dinner',
        travelTime: '5 to 6 hours by road, the last part as a game drive',
      },
      {
        title: 'Full day in the Serengeti',
        description:
          'A whole day of game drives around the Seronera valley and the plains beyond it, looking for lion, leopard and cheetah and whatever else the day brings. You can come back to camp for lunch or stay out with a picnic.',
        activities: ['Morning and afternoon game drives', 'Optional sunrise balloon flight, booked in advance'],
        locations: ['Central Serengeti'],
        accommodation: SAFARI_STAY('in the central Serengeti'),
        meals: 'Breakfast, lunch, dinner',
      },
      {
        title: 'Serengeti to the Ngorongoro highlands',
        description:
          'An early game drive, then back across the plains with a picnic lunch on the way, climbing into the highlands by late afternoon.',
        activities: ['Early morning game drive', 'Game drive out of the park'],
        locations: ['Central Serengeti', 'Naabi Hill', 'Ngorongoro highlands or Karatu'],
        accommodation: SAFARI_STAY('on the crater rim or in the Karatu area'),
        meals: 'Breakfast, lunch, dinner',
        travelTime: '5 to 6 hours by road, including game viewing',
      },
      {
        title: 'Ngorongoro Crater, then fly to Zanzibar',
        description:
          'A dawn descent for a morning on the crater floor, then the drive to Arusha for a late afternoon flight to Zanzibar, where a driver takes you to your hotel. Flight times change with the season; if the schedule is too tight for your dates, we plan a night in Arusha and a morning flight instead, and tell you so in the quote.',
        activities: ['Dawn game drive on the crater floor', 'Drive to Arusha airport', 'Flight to Zanzibar and transfer to the beach'],
        locations: ['Ngorongoro Crater', 'Arusha', 'Zanzibar'],
        accommodation: 'Beach hotel in Zanzibar, chosen to match your comfort level',
        meals: 'Breakfast, lunch',
        travelTime: 'About 3 hours by road, then about 1.5 hours by air',
      },
      {
        title: 'A free day on the beach',
        description:
          'No alarm and no plan. Swim, sleep, walk along the sand at low tide. If you want to be on the water, a snorkeling trip or a sunset dhow cruise can be arranged.',
        activities: ['Free day', 'Optional snorkeling trip or sunset dhow cruise'],
        locations: ['Zanzibar'],
        accommodation: 'Beach hotel in Zanzibar, chosen to match your comfort level',
        meals: 'Breakfast',
      },
      {
        title: 'Spice farm and Stone Town',
        description:
          'A morning at a spice farm, tasting your way through cloves, cinnamon, vanilla and fresh fruit, followed by a guided walk through the lanes and markets of Stone Town. You are back at the beach for the afternoon.',
        activities: ['Spice farm tour and tasting', 'Guided walk through Stone Town'],
        locations: ['Spice farm', 'Stone Town'],
        accommodation: 'Beach hotel in Zanzibar, chosen to match your comfort level',
        meals: 'Breakfast',
        travelTime: 'About 1 to 1.5 hours by road each way',
      },
      {
        title: 'Departure from Zanzibar',
        description:
          'A last morning by the sea and a transfer to Zanzibar airport for your flight home. Extra nights are easy to add.',
        activities: ['Transfer to the airport'],
        locations: ['Zanzibar'],
        meals: 'Breakfast',
        travelTime: 'About 1 to 1.5 hours by road',
      },
    ],
  },

  // ── Cultural & adventure ──
  {
    slug: 'mto-wa-mbu-culture-lake-manyara-walk-2-days',
    title: 'Mto wa Mbu Culture & Lake Manyara Walking Experience, 2 days',
    serviceLine: 'CULTURAL_ADVENTURE',
    category: 'cultural-tours',
    summary: 'A day on foot and by bicycle in a Rift Valley farming town, a night nearby, and a morning walking in Lake Manyara National Park with a ranger.',
    description: paragraphs(
      'Mto wa Mbu sits where streams from the Rift Valley wall water a strip of very green land. People from many of Tanzania\'s ethnic groups have settled here to farm, and a walk through the town passes banana groves, rice paddies, woodcarvers\' workshops and a busy market in a single afternoon.',
      'The visits are run by the village\'s own cultural tourism programme, with guides who live there. Lunch is cooked by local women and eaten in a family compound. It is an easy, friendly way to see daily life that most safaris drive straight past.',
      'The second day is spent in Lake Manyara National Park without a vehicle for once: a walk with an armed park ranger and time on the treetop walkway in the groundwater forest. This short trip stands on its own or opens a longer safari.',
    ),
    highlights: [
      'Village walk with a guide from Mto wa Mbu',
      'Home-cooked local lunch',
      'Bicycle ride through the farms towards the lake',
      'Ranger-led walk in Lake Manyara National Park',
      'Treetop walkway through the forest canopy',
    ],
    durationDays: 2,
    durationNights: 1,
    difficulty: 'EASY',
    travelStyles: ['PRIVATE', 'GROUP'],
    accommodationTiers: ['BUDGET', 'STANDARD', 'MID_RANGE'],
    minTravelers: 1,
    startLocation: 'Moshi or Arusha',
    endLocation: 'Moshi or Arusha',
    included: [
      'Transport from and back to Moshi or Arusha with a driver-guide',
      'Village walk and bicycle ride with a local guide',
      'Local lunch in the village',
      'One night near Mto wa Mbu with dinner and breakfast',
      'Lake Manyara National Park entry fee',
      'Ranger-led walk and treetop walkway fees',
      'Drinking water',
    ],
    excluded: ['Tips for guides and the ranger', 'Drinks other than water', 'Travel insurance', 'Personal expenses and anything you buy in the market'],
    destinations: ['lake-manyara'],
    hero: 'manyara-lake',
    gallery: ['manyara-elephant', 'flamingos', 'safari-vehicle-road'],
    seoTitle: 'Mto wa Mbu cultural tour and Lake Manyara walk',
    seoDescription: 'Two days in Mto wa Mbu and Lake Manyara: a village walk, local lunch, bicycle ride, and a ranger-led walk and treetop walkway in the park.',
    itinerary: [
      {
        title: 'To Mto wa Mbu: village walk, local lunch and bicycle ride',
        description:
          'You drive to Mto wa Mbu in the morning and meet your village guide. The walk goes through banana plantations, where you learn how many kinds are grown here and what each is for, then past rice fields, a carving workshop and the market. Lunch is a spread of local dishes. In the afternoon you cycle on flat tracks through the farms towards the lake shore; if you would rather not ride, the guide will walk a shorter route with you.',
        activities: ['Guided village and farm walk', 'Visit to woodcarvers and the market', 'Home-cooked local lunch', 'Bicycle ride towards the lake shore'],
        locations: ['Moshi or Arusha', 'Mto wa Mbu'],
        accommodation: 'Lodge or tented camp near Mto wa Mbu, chosen to match your comfort level',
        meals: 'Lunch, dinner',
        travelTime: 'About 2 hours by road from Arusha, about 4 from Moshi',
      },
      {
        title: 'Lake Manyara on foot, and the drive back',
        description:
          'After an early breakfast you enter Lake Manyara National Park. An armed ranger leads the walk and explains tracks, plants and birds as you go; the pace is slow and you keep a respectful distance from large animals. Then comes the treetop walkway, a series of suspension bridges through the forest canopy. You leave the park around midday and drive back, arriving in the late afternoon.',
        activities: ['Ranger-led walk in the park', 'Treetop canopy walkway', 'Return drive'],
        locations: ['Lake Manyara National Park', 'Moshi or Arusha'],
        meals: 'Breakfast, lunch',
        travelTime: 'About 2 hours by road to Arusha, about 4 to Moshi',
      },
    ],
  },
  {
    slug: 'serengeti-hot-air-balloon-safari',
    title: 'Serengeti Hot Air Balloon Safari',
    serviceLine: 'CULTURAL_ADVENTURE',
    category: 'hot-air-balloon-safaris',
    summary: 'An hour in the air over the plains at sunrise, followed by breakfast in the bush. Added to any safari that spends a night in the Serengeti.',
    description: paragraphs(
      'From a balloon the Serengeti makes sense in a way it does not from the ground. You see how the rivers thread through the grassland, where the herds are gathered, and how far it all goes. The basket drifts with the wind, low enough at times to look into the treetops.',
      'This is an add-on rather than a trip of its own. It takes the first few hours of a morning you are already spending in the park, and you rejoin your guide afterwards for the rest of the day. Flights are run by a licensed balloon company, not by us; we book your place and arrange the timing with your camp.',
      'Places are limited and should be reserved when you book your safari. Flights depend on the weather and the pilot has the final word. If a flight is cancelled for safety, the operator\'s refund terms apply and we pass them on in full. The operator also sets a minimum age and other safety conditions, which we confirm before you book.',
    ),
    highlights: [
      'Sunrise from the air over the Serengeti',
      'About an hour of flight',
      'Breakfast in the bush after landing',
      'Fits into a normal safari morning',
    ],
    durationDays: 1,
    durationNights: 0,
    difficulty: 'EASY',
    travelStyles: ['PRIVATE', 'GROUP'],
    accommodationTiers: [],
    minTravelers: 1,
    startLocation: 'Your lodge or camp in the Serengeti',
    endLocation: 'Your lodge or camp in the Serengeti',
    included: [
      'Pre-dawn transfer from your Serengeti lodge or camp to the launch site',
      'Balloon flight of about one hour with a licensed operator',
      'Breakfast in the bush after landing',
      'Return to your guide or camp after breakfast',
    ],
    excluded: [
      'Your safari, park fees and accommodation, which are quoted separately',
      'Tips for the balloon crew',
      'Travel insurance',
    ],
    destinations: ['serengeti-national-park'],
    hero: 'serengeti-balloons',
    gallery: ['giraffes-balloon', 'serengeti-acacia-sunset', 'zebras-plain'],
    seoTitle: 'Serengeti hot air balloon safari',
    seoDescription: 'Add a sunrise hot air balloon flight to your Serengeti safari: how the morning works, what is included and what to know before booking.',
    itinerary: [
      {
        title: 'Sunrise flight over the Serengeti and bush breakfast',
        description:
          'You are collected from your camp well before dawn and driven to the launch site, where the pilot gives a safety briefing while the balloon is inflated. You lift off as the sun comes up and drift for about an hour, sometimes high for the view, sometimes just above the grass. After landing there is a toast and a cooked breakfast laid out in the open. You are then driven to meet your own guide and carry on with a game drive.',
        activities: ['Pre-dawn pick-up and safety briefing', 'Balloon flight at sunrise', 'Breakfast in the bush', 'Continue with your game drive'],
        locations: ['Serengeti National Park'],
        meals: 'Breakfast',
        travelTime: 'About 4 hours in total, from pick-up to rejoining your guide',
      },
    ],
  },

  // ── Day trips from Moshi ──
  {
    slug: 'materuni-waterfalls-coffee-tour',
    title: 'Materuni Waterfalls & Coffee Tour',
    serviceLine: 'DAY_TRIP',
    category: 'day-trips-from-moshi',
    summary: 'A walk through a Chagga village on the slopes of Kilimanjaro to a tall waterfall, then coffee made by hand from bean to cup.',
    description: paragraphs(
      'Materuni is a village in the green foothills above Moshi, home to the Chagga people who have farmed these slopes for centuries. The day has two halves: a walk to the waterfall, and an hour or two learning how coffee is grown and prepared here.',
      'The path to the falls winds through small farms of banana, avocado and coffee, with a local guide pointing out plants and their uses. The waterfall drops in a single long plume into a cold pool, and you can swim if you are feeling brave.',
      'Back in the village a family shows you the whole process by hand: pulping, drying, pounding off the husk, roasting over a fire, grinding with a wooden pestle to a work song, and finally drinking the result. Lunch is local food cooked in the village. It is an easy and sociable day, good for the day before or after a climb.',
    ),
    highlights: [
      'Walk through Chagga farms on the lower slopes of Kilimanjaro',
      'Materuni waterfall, with an optional swim',
      'Roast and grind your own coffee by hand',
      'Local lunch in the village',
      'Back in Moshi by mid-afternoon',
    ],
    durationDays: 1,
    durationNights: 0,
    difficulty: 'EASY',
    travelStyles: ['PRIVATE', 'GROUP'],
    accommodationTiers: [],
    minTravelers: 1,
    startLocation: 'Moshi',
    endLocation: 'Moshi',
    included: ['Transport from and back to your hotel in Moshi', 'Local village guide', 'Village and waterfall entry fees', 'Coffee experience', 'Local lunch', 'Drinking water'],
    excluded: DAY_TRIP_EXCLUDED,
    destinations: ['mount-kilimanjaro'],
    // Stand-in until there is a real photograph of the waterfall or the coffee farm (none in the library yet).
    hero: 'safari-vehicle-road',
    gallery: ['kili-forest'],
    seoTitle: 'Materuni waterfalls and coffee tour from Moshi',
    seoDescription: 'A day trip from Moshi to Materuni: a village walk to the waterfall, a hands-on Chagga coffee experience and a local lunch.',
    itinerary: [
      {
        title: 'Materuni village, the waterfall and coffee by hand',
        description:
          'We collect you from your hotel in the morning for the short drive up to Materuni. With a village guide you walk through the farms to the waterfall, about 40 minutes each way on a path that is uneven and can be slippery after rain, so wear shoes with grip. After time at the falls you walk back for the coffee session and a lunch of local dishes, and return to Moshi in the afternoon.',
        activities: ['Guided walk through village farms', 'Time at the waterfall, optional swim', 'Hands-on coffee roasting and grinding', 'Local lunch'],
        locations: ['Moshi', 'Materuni village', 'Materuni waterfall'],
        meals: 'Lunch',
        travelTime: 'About 45 minutes by road each way, and about 1.5 hours of walking in total',
      },
    ],
  },
  {
    slug: 'kikuletwa-chemka-hot-springs-day-trip',
    title: 'Kikuletwa (Chemka) Hot Springs Day Trip',
    serviceLine: 'DAY_TRIP',
    category: 'day-trips-from-moshi',
    summary: 'A clear, warm, spring-fed pool shaded by fig trees in the dry country between Moshi and Arusha. Bring a swimsuit.',
    description: paragraphs(
      'Kikuletwa, which most people call Chemka, is a surprise. You drive through dusty, thorny bush and arrive at a pool of clear blue-green water under tall fig trees, fed by underground springs from the direction of Kilimanjaro.',
      'Despite the name, the water is pleasantly warm rather than hot. It is clear enough to see the bottom, and deep in places, so it suits people who are comfortable swimmers. There is a rope swing, tree roots to sit on, and small fish that nibble at your feet.',
      'There is not much else to do, and that is the point. It is a very good way to spend the day after coming down from the mountain. The springs are popular with local families and can be busy at weekends and on public holidays, so go on a weekday if you can.',
    ),
    highlights: [
      'Swim in clear, warm spring water',
      'Shade from old fig trees',
      'A rope swing over the pool',
      'An easy day after a Kilimanjaro climb',
    ],
    durationDays: 1,
    durationNights: 0,
    difficulty: 'EASY',
    travelStyles: ['PRIVATE', 'GROUP'],
    accommodationTiers: [],
    minTravelers: 1,
    startLocation: 'Moshi',
    endLocation: 'Moshi',
    included: ['Transport from and back to your hotel in Moshi', 'Driver-guide', 'Entry fee to the springs', 'Lunch', 'Drinking water'],
    excluded: [...DAY_TRIP_EXCLUDED, 'Swimwear and towel'],
    destinations: [],
    // Stand-in until there is a real photograph of the springs (none in the library yet).
    hero: 'manyara-lake',
    gallery: [],
    seoTitle: 'Kikuletwa (Chemka) hot springs day trip from Moshi',
    seoDescription: 'A day trip from Moshi to the Kikuletwa (Chemka) hot springs: what the pool is like, what to bring and how the day runs.',
    itinerary: [
      {
        title: 'Moshi to the Kikuletwa springs and back',
        description:
          'A mid-morning pick-up from your hotel. The drive heads west and then south off the main road, the last part on a rough, dusty track through small villages and dry bush. You have several hours at the springs to swim, float and sit in the shade, with lunch by the water. Changing areas are basic. We return to Moshi in the late afternoon.',
        activities: ['Swimming in the spring-fed pool', 'Lunch by the water', 'Time to relax in the shade'],
        locations: ['Moshi', 'Kikuletwa (Chemka) springs'],
        meals: 'Lunch',
        travelTime: 'About 1.5 hours by road each way, partly on a rough track',
      },
    ],
  },
  {
    slug: 'arusha-national-park-day-trip',
    title: 'Arusha National Park Day Trip',
    serviceLine: 'DAY_TRIP',
    category: 'day-trips-from-moshi',
    summary: 'A small, varied park at the foot of Mount Meru: forest with colobus monkeys, a crater, lakes with waterbirds, and giraffe on open ground.',
    description: paragraphs(
      'Arusha National Park is the closest park to Moshi and fits comfortably into a day. It is small, but few places pack in so much variety: montane forest, the swampy floor of Ngurdoto Crater seen from its rim, open grassland, and the Momella Lakes, each a slightly different colour.',
      'It is a good place to see black-and-white colobus monkeys, which are hard to find elsewhere on the northern circuit, along with giraffe, buffalo, zebra, warthog and bushbuck. The lakes attract waterbirds and, at times, flamingos. On a clear day you have Mount Meru directly above you and Kilimanjaro on the horizon.',
      'This is not the park for lions or large elephant herds, and we would rather say so now. It is a gentle, scenic introduction to safari, and one of the few northern parks where you can also walk with a ranger or paddle a canoe. Both can be added on request.',
    ),
    highlights: [
      'Black-and-white colobus monkeys in the forest',
      'Giraffe, buffalo and zebra on the open plain',
      'The Momella Lakes and their waterbirds',
      'View into Ngurdoto Crater',
      'Views of Mount Meru, and of Kilimanjaro on a clear day',
    ],
    durationDays: 1,
    durationNights: 0,
    difficulty: 'EASY',
    travelStyles: ['PRIVATE', 'GROUP'],
    accommodationTiers: [],
    minTravelers: 1,
    startLocation: 'Moshi',
    endLocation: 'Moshi',
    included: ['Safari vehicle with a pop-up roof and driver-guide', 'Arusha National Park entry fees', 'Picnic lunch', 'Drinking water', 'Pick-up and drop-off at your hotel in Moshi'],
    excluded: [...DAY_TRIP_EXCLUDED, 'Optional ranger-led walk or canoeing'],
    destinations: [],
    hero: 'kili-giraffes',
    gallery: ['flamingos', 'safari-vehicle-road', 'giraffe-golden'],
    seoTitle: 'Arusha National Park day trip from Moshi',
    seoDescription: 'A one-day safari from Moshi to Arusha National Park: colobus monkeys, giraffe, the Momella Lakes and Ngurdoto Crater.',
    itinerary: [
      {
        title: 'A day in Arusha National Park',
        description:
          'An early start from Moshi gets you to the park gate by mid-morning. You drive through the forest, looking up for colobus and blue monkeys, to the rim of Ngurdoto Crater, then out across the open ground known as the Little Serengeti, where giraffe and buffalo graze. Lunch is a picnic at a viewpoint over the Momella Lakes. The afternoon loop passes the lakes before you leave the park and drive back, reaching Moshi in the early evening.',
        activities: ['Forest game drive', 'Ngurdoto Crater viewpoints', 'Picnic lunch above the Momella Lakes', 'Afternoon game drive around the lakes'],
        locations: ['Moshi', 'Arusha National Park', 'Ngurdoto Crater', 'Momella Lakes'],
        meals: 'Lunch',
        travelTime: 'About 1.5 hours by road each way',
      },
    ],
  },
  {
    slug: 'kilimanjaro-marangu-day-hike',
    title: 'Kilimanjaro Marangu Day Hike',
    serviceLine: 'DAY_TRIP',
    category: 'day-trips-from-moshi',
    summary: 'Walk the first stage of the Marangu route through the rainforest to Mandara Hut at 2,720 m, and be back in Moshi for dinner.',
    description: paragraphs(
      'You do not need a week to set foot on Kilimanjaro. This hike follows the opening day of the Marangu route, from the park gate up through montane rainforest to the first set of huts, and returns the same way.',
      'The path is wide and well kept but it climbs all the way, about 860 metres over eight kilometres. Anyone who walks regularly will manage it at a steady pace. The forest is the attraction: huge trees hung with moss, tree ferns, streams, and often blue monkeys or black-and-white colobus overhead.',
      'From Mandara Hut a short extra walk leads to Maundi Crater, a small grassy bowl on the edge of the moorland with views east towards Kenya when the cloud allows. The summit is not visible from this part of the mountain on most days, so come for the forest rather than for a view of the peak.',
    ),
    highlights: [
      'Walk on Kilimanjaro without committing to a full climb',
      'Montane rainforest with monkeys and birdlife',
      'Mandara Hut, 2,720 m',
      'Optional extra walk to Maundi Crater',
      'A useful warm-up before a climb',
    ],
    durationDays: 1,
    durationNights: 0,
    difficulty: 'MODERATE',
    routeName: 'Marangu',
    travelStyles: ['PRIVATE', 'GROUP'],
    accommodationTiers: [],
    minTravelers: 1,
    startLocation: 'Moshi',
    endLocation: 'Moshi',
    included: ['Transport from and back to your hotel in Moshi', 'Kilimanjaro National Park day entry and rescue fees', 'Licensed mountain guide', 'Packed lunch', 'Drinking water'],
    excluded: [...DAY_TRIP_EXCLUDED, 'Walking boots, rain jacket and other personal gear'],
    destinations: ['mount-kilimanjaro'],
    hero: 'kili-trail',
    gallery: ['kili-hikers', 'kili-peak', 'kili-forest'],
    seoTitle: 'Kilimanjaro day hike on the Marangu route',
    seoDescription: 'A one-day Kilimanjaro hike from Moshi: Marangu Gate through the rainforest to Mandara Hut at 2,720 m, with an optional walk to Maundi Crater.',
    itinerary: [
      {
        title: 'Marangu Gate to Mandara Hut and back',
        description:
          'We leave Moshi early and drive up to Marangu Gate at about 1,860 m, where your guide completes the park registration. The walk up through the forest takes three to four hours at an easy pace. You eat your packed lunch at Mandara Hut and, if there is time and energy, walk fifteen minutes further to the rim of Maundi Crater. The descent by the same path takes two to three hours. It often rains in the forest, so bring a waterproof jacket whatever the forecast.',
        activities: ['Park registration at Marangu Gate', 'Rainforest hike to Mandara Hut', 'Optional walk to Maundi Crater', 'Descent to the gate'],
        locations: ['Moshi', 'Marangu Gate (1,860 m)', 'Mandara Hut (2,720 m)', 'Maundi Crater'],
        meals: 'Lunch',
        travelTime: 'About 1 hour by road each way, and 5 to 7 hours of walking, about 16 km in total',
      },
    ],
  },
];

// ───────────────────────── FAQs ─────────────────────────

const FAQS: FaqSeed[] = [
  {
    category: 'Before you travel',
    question: 'Do I need a visa to visit Tanzania?',
    answer: paragraphs(
      'Most visitors do. Many nationalities can apply online through the official Tanzania Immigration e-visa service before they travel, and some can also get a visa on arrival. A smaller number of nationalities are exempt, and a few must apply well in advance through an embassy.',
      'Your passport normally needs to be valid for at least six months from the day you arrive. Zanzibar is part of Tanzania, so the same visa covers it, but Zanzibar has also introduced its own entry requirements for visitors, such as compulsory travel insurance bought through an official portal.',
      'Rules, fees and processing times change. Please check the Tanzania Immigration Services website or the nearest Tanzanian embassy for your nationality before you book flights, and use only the official government site to apply. We are happy to point you to the right page, but we cannot issue visas or guarantee entry.',
    ),
  },
  {
    category: 'Before you travel',
    question: 'Which vaccinations do I need, and what about malaria?',
    answer: paragraphs(
      'We are tour planners, not doctors, so the right person to ask is a travel clinic or your own doctor, ideally six to eight weeks before you leave. They will look at your health, your vaccination record and exactly where you are going.',
      'Two points come up for nearly everyone. Tanzania asks for a yellow fever vaccination certificate from travellers arriving from a country with a risk of yellow fever, which can include a long airport transit in one; check the current rule for your exact route. And malaria is present in most of the country, including the safari parks and the coast, so your doctor will probably discuss anti-malarial tablets as well as insect repellent, long sleeves in the evening and sleeping under a net.',
      'For current official advice, see the World Health Organization and your own government\'s travel health pages.',
    ),
  },
  {
    category: 'Before you travel',
    question: 'What should I pack?',
    answer: paragraphs(
      'For a safari: light clothes in neutral colours, a warm layer for early mornings and for the Ngorongoro rim, a hat, sunglasses, sunscreen, insect repellent, comfortable closed shoes and binoculars if you have them. Very dark blue and black are best avoided in areas with tsetse flies. Pack in a soft bag rather than a hard suitcase; it fits the vehicle better, and light aircraft require it and have a strict weight limit.',
      'For Kilimanjaro you need proper cold-weather and waterproof clothing, broken-in boots and a warm sleeping bag. We send a full kit list when you book.',
      'For Zanzibar: swimwear and light clothing for the beach, and something that covers shoulders and knees for Stone Town and the villages, where modest dress is appreciated.',
      'Tanzania bans plastic carrier bags, so please do not bring them in your luggage. Zip-lock toiletry bags for the flight are accepted.',
    ),
  },
  {
    category: 'When to go',
    question: 'When is the best time to visit Tanzania?',
    answer: paragraphs(
      'There is no bad month, but there are different ones. The long dry season from June to October is the most popular: the grass is short, animals gather near water, and the skies are clear. January and February are also mostly dry and are the time of the wildebeest calving in the southern Serengeti.',
      'The long rains fall roughly from March to May. Some roads get muddy and a few camps close, but the parks are green, quiet and less expensive. There are usually shorter rains in November and early December.',
      'For Kilimanjaro the drier months are January to early March and June to October. For Zanzibar, June to October and December to February have the most reliable beach weather. Weather varies from year to year, so treat all of this as a guide rather than a promise, and tell us your dates so we can suggest what suits them.',
    ),
  },
  {
    category: 'Kilimanjaro',
    question: 'How fit do I need to be to climb Kilimanjaro?',
    answer: paragraphs(
      'You do not need climbing experience. The standard routes are walks, with some easy scrambling on the Barranco Wall. You do need to be able to walk for five to seven hours a day for several days in a row, and for much longer on summit night.',
      'The real challenge is altitude, and it does not respect fitness. Very fit people can be affected and less athletic people can do well. What helps most is time: a route of seven or eight days gives your body longer to adjust than one of five or six. On the mountain, walking slowly, "pole pole" as the guides say, drinking plenty and telling your guide honestly how you feel all make a difference.',
      'A few months of regular hill walking with a day pack is good preparation. Please see your doctor before booking, especially if you have a heart, lung or blood pressure condition, and make sure your travel insurance covers trekking to 6,000 metres.',
    ),
  },
  {
    category: 'On your trip',
    question: 'Is tipping expected?',
    answer: paragraphs(
      'Tipping is customary in Tanzania\'s tourism industry and is an important part of the income of safari guides, lodge staff and mountain crews. It is not included in our prices, and it is always at your discretion and should reflect the service you received.',
      'On Kilimanjaro, tips are usually given at the end of the climb and shared among the whole crew: guides, cook and porters. On safari, the guide is usually tipped at the end of the trip, and most lodges have a shared tip box for staff.',
      'Suitable amounts depend on the length of the trip and the size of your group and crew. Ask us when you book and we will share current guidance, so that you can budget for it and bring the right cash.',
    ),
  },
];

// ───────────────────────── Travel guides ─────────────────────────

const GUIDES: GuideSeed[] = [
  {
    slug: 'best-time-to-visit-tanzania',
    title: 'The best time to visit Tanzania, month by month',
    excerpt: 'Dry season or green season, migration in the south or the north, a clear summit or an empty beach. What each part of the year is good for.',
    category: 'Planning',
    cover: 'serengeti-acacia-sunset',
    seoTitle: 'Best time to visit Tanzania',
    seoDescription: 'When to go to Tanzania for safari, the Great Migration, Kilimanjaro and Zanzibar: a plain month-by-month guide to seasons and weather.',
    body: paragraphs(
      'People often ask for the best month to come, and the honest answer is that it depends on what you want to see. Tanzania sits just south of the equator, so temperatures do not change much through the year. What changes is the rain, and the rain decides where the animals are, how the roads are, and how many other visitors you will meet.',
      'January and February are warm and mostly dry. This is calving season on the short-grass plains of the southern Serengeti and the Ndutu area, when hundreds of thousands of wildebeest are born within a few weeks and predators are never far away. It is also a good window for Kilimanjaro, usually with clear mornings and fewer climbers than in the middle of the year, and a fine time for Zanzibar.',
      'March, April and May bring the long rains. Showers can be heavy, some tracks become difficult, and a number of camps in the remoter parks close. In return the landscape is green, the light is beautiful after rain, there are very few vehicles, and many lodges lower their rates. Birdwatching is at its best. If you do not mind some mud and an afternoon downpour, this is a rewarding and good-value time to travel.',
      'June to October is the long dry season and the busiest time of year. The grass dies back and water becomes scarce, so animals gather along rivers and at waterholes and are easier to find. Tarangire fills with elephants. The migration moves through the west of the Serengeti in June and reaches the north around July, where the herds cross the Mara River back and forth until about October. Days are sunny, nights can be cold in the highlands, and you need to book well ahead for the best-placed camps. The southern parks, such as Nyerere, are also at their best in these months.',
      'November and early December usually bring the short rains: lighter, patchier showers that turn the plains green again and draw the herds back south. It is a quieter period with lower prices, and a good time for people who prefer to have a sighting to themselves.',
      'For Kilimanjaro, most people choose January to early March or June to October. For the beach, Zanzibar is at its most reliable from June to October and from December to February, and wettest from about March to May.',
      'One caution. Rainfall does not follow the calendar exactly, and it has become less predictable in recent years. The herds follow the grass, not a timetable. Use this as a guide, tell us your dates, and we will plan the route that makes the most of them.',
    ),
  },
  {
    slug: 'choosing-a-kilimanjaro-route',
    title: 'Choosing a Kilimanjaro route',
    excerpt: 'Lemosho, Machame, Marangu, Rongai or Umbwe: how the main routes differ, and why the number of days matters more than the name.',
    category: 'Kilimanjaro',
    cover: 'kili-trail',
    seoTitle: 'How to choose a Kilimanjaro route',
    seoDescription: 'A plain comparison of the Lemosho, Machame, Marangu, Rongai and Umbwe routes on Kilimanjaro, and how many days to allow.',
    body: paragraphs(
      'There are several established routes up Kilimanjaro, and none of them needs ropes or climbing skills. They differ in scenery, in how busy they are, in whether you sleep in tents or huts, and above all in how much time they give your body to get used to the altitude. That last point matters most. More people turn back because of altitude than for any other reason, and an extra day or two on the mountain improves your chances more than any amount of training.',
      'Lemosho starts on the quiet western side and crosses the Shira Plateau before joining the southern circuit. It is the route we suggest most often. The first days are peaceful, the scenery is the most varied on the mountain, and the seven and eight day versions allow gradual acclimatisation. It takes a little longer to reach the start, and the extra days add to the cost.',
      'Machame is the best-known camping route. It climbs from the south through rainforest to the edge of the Shira Plateau and then follows the same line as Lemosho past Lava Tower, the Barranco Wall and Barafu. It is beautiful and well travelled, so expect company in the high season. Six days is possible, but seven is noticeably kinder.',
      'Marangu is the oldest route and the only one with sleeping huts, which have bunks and mattresses instead of tents. It goes up and down the same path on the south-eastern side. The gradient is gentle, which leads some people to think of it as the easy option, but the usual five-day schedule is short on acclimatisation. If you choose Marangu, take the six-day version with an extra night at Horombo.',
      'Rongai approaches from the north, close to the Kenyan border. That side is drier, so it is a sensible choice in the wetter months, and it is much quieter. The climb is steady and the longer version by Mawenzi Tarn is very fine. You descend by Marangu, so you see both sides. The forest is thinner here than in the south.',
      'Umbwe is short, steep and direct, reaching Barranco in two days. It is the least crowded southern route and the hardest on the body, because height is gained so quickly. We suggest it only for fit walkers with some experience of altitude, and with an added acclimatisation day.',
      'So which one? If you have eight days, Lemosho. If you have seven, Lemosho, Machame or Rongai. If you would rather sleep in a hut than a tent, Marangu over six days. If you are travelling in the rainy months, look at Rongai. Whatever you choose, give it as many days as you can afford, walk slowly, and be honest with your guide about how you feel. We live at the foot of this mountain and are glad to talk it through with you.',
    ),
  },
  {
    slug: 'zanzibar-after-safari',
    title: 'Zanzibar after a safari: how to plan it',
    excerpt: 'How to get from the bush to the beach, how many nights to allow, and how to choose between the north and east coasts.',
    category: 'Zanzibar',
    cover: 'zanzibar-turquoise',
    seoTitle: 'Zanzibar after a safari',
    seoDescription: 'Planning Zanzibar after a Tanzania safari: flights from Arusha and the Serengeti, how many nights to stay, and which coast to choose.',
    body: paragraphs(
      'A safari is wonderful and it is also tiring. The days start before sunrise, the roads are rough, and by the end of a week most people are ready to stop moving. That is why so many trips to Tanzania finish in Zanzibar, and why we suggest doing it in that order: animals first, sea second.',
      'Getting there is simple. There are daily flights to Zanzibar from Arusha and from Kilimanjaro airport, taking about an hour and a half, and light aircraft also fly from airstrips in the Serengeti, usually with a stop or a change on the way. Flying straight out of the park saves a full day of driving back to Arusha, at a higher fare. Schedules shift with the season, so we check the timings for your dates before fixing the last day of the safari.',
      'How long should you stay? Three nights is the minimum that feels like a rest. Four or five lets you do a couple of outings and still have empty days. With a week you can split your time between Stone Town and the beach, or between two coasts.',
      'The coast you choose matters more than most people expect, because of the tide. On the east side, around Paje, Jambiani and Bwejuu, a reef lies far offshore and the lagoon behind it is shallow. At low tide the sea draws back a long way, leaving sandbars and pools and women tending seaweed farms. It is beautiful and quiet, and very good for kitesurfing, but you cannot always swim in front of your hotel. In the north, at Nungwi and Kendwa, the water stays deep enough to swim at any hour, the sunsets are over the sea, and there are more restaurants and more people.',
      'Stone Town deserves at least half a day, and a night if you like old cities. Walk it with a guide the first time; the lanes are a maze and the history is not obvious from the street. A spice farm visit combines well with it. Other good outings are Jozani Forest for the red colobus monkeys, a snorkeling trip to Mnemba Atoll, and an evening on a dhow.',
      'A few practical notes. Zanzibar is largely Muslim. Swimwear is fine on the beach and at your hotel, but please cover shoulders and knees in town and in villages. During Ramadan some restaurants in Stone Town close in the daytime, though hotels serve as usual. From about March to May the long rains bring heavy showers and some hotels shut for the season. And check the current entry requirements for Zanzibar before you fly, since they are set separately from the mainland\'s and have changed in recent years.',
    ),
  },
];

// ───────────────────────── Checks ─────────────────────────

function photo(name: PhotoName) {
  const p = PHOTOS[name];
  if (!p) throw new Error(`Unknown photo "${name}" (see src/lib/media.ts).`);
  return { url: p.src, alt: p.alt };
}

/** Stops the script before anything is written if the content above is inconsistent. */
function validate(): string[] {
  const warnings: string[] = [];
  const unique = (label: string, slugs: string[]) => {
    const seen = new Set<string>();
    for (const s of slugs) {
      if (seen.has(s)) throw new Error(`Duplicate ${label} slug: ${s}`);
      seen.add(s);
    }
    return seen;
  };
  const categorySlugs = unique('category', CATEGORIES.map((c) => c.slug));
  const destinationSlugs = unique('destination', DESTINATIONS.map((d) => d.slug));
  unique('package', PACKAGES.map((p) => p.slug));
  unique('guide', GUIDES.map((g) => g.slug));

  for (const c of CATEGORIES) if (c.image) photo(c.image);

  for (const d of DESTINATIONS) {
    photo(d.hero);
    d.gallery.forEach(photo);
    if (d.gallery.length < 2 || d.gallery.length > 4) throw new Error(`${d.slug}: a destination needs 2 to 4 gallery photos.`);
    if (d.latitude < -12 || d.latitude > -0.9 || d.longitude < 29 || d.longitude > 41) {
      throw new Error(`${d.slug}: coordinates are outside Tanzania.`);
    }
  }

  for (const p of PACKAGES) {
    // The rule from the brief: one itinerary day for every day of the trip, no more, no fewer.
    if (p.itinerary.length !== p.durationDays) {
      throw new Error(`${p.slug}: itinerary has ${p.itinerary.length} days but durationDays is ${p.durationDays}.`);
    }
    if (p.durationNights < 0 || p.durationNights > p.durationDays) throw new Error(`${p.slug}: durationNights is not possible.`);
    if (!categorySlugs.has(p.category)) throw new Error(`${p.slug}: unknown category "${p.category}".`);
    const category = CATEGORIES.find((c) => c.slug === p.category);
    if (category && category.serviceLine !== p.serviceLine) throw new Error(`${p.slug}: category belongs to another service line.`);
    for (const d of p.destinations) if (!destinationSlugs.has(d)) throw new Error(`${p.slug}: unknown destination "${d}".`);
    if (p.maxTravelers !== undefined && p.maxTravelers < p.minTravelers) throw new Error(`${p.slug}: maxTravelers is below minTravelers.`);
    if (p.highlights.length === 0 || p.included.length === 0 || p.excluded.length === 0) throw new Error(`${p.slug}: lists must not be empty.`);
    photo(p.hero);
    p.gallery.forEach(photo);
    if (p.gallery.length > 5) throw new Error(`${p.slug}: at most 5 gallery photos.`);
    if (p.gallery.includes(p.hero)) throw new Error(`${p.slug}: the hero photo is repeated in the gallery.`);
    if (p.gallery.length < 3) {
      warnings.push(`${p.slug}: only ${p.gallery.length} gallery photo(s). The photo library has nothing else that honestly fits; add real photos in the admin.`);
    }
    for (const day of p.itinerary) {
      if (!day.title.trim() || !day.description.trim()) throw new Error(`${p.slug}: an itinerary day is missing its title or description.`);
    }
  }

  for (const g of GUIDES) photo(g.cover);
  return warnings;
}

// ───────────────────────── Writing ─────────────────────────

type Outcome = 'created' | 'updated' | 'skipped';
type Tally = { created: string[]; updated: string[]; skipped: string[] };
const newTally = (): Tally => ({ created: [], updated: [], skipped: [] });

/** A record counts as edited by a person once its updatedAt has moved away from its createdAt. */
const edited = (row: { createdAt: Date; updatedAt: Date }) => row.createdAt.getTime() !== row.updatedAt.getTime();

async function seedCategories(tally: Tally, stamp: Date) {
  for (const [index, c] of CATEGORIES.entries()) {
    const existing = await db.tourCategory.findUnique({ where: { slug: c.slug }, select: { id: true, createdAt: true, updatedAt: true } });
    if (existing && edited(existing)) {
      tally.skipped.push(c.slug);
      continue;
    }
    const data = {
      name: c.name,
      serviceLine: c.serviceLine,
      description: c.description,
      imageUrl: c.image ? photo(c.image).url : null,
      sortOrder: index,
    };
    if (existing) {
      // Keeping updatedAt equal to createdAt marks the row as still untouched by a person.
      await db.tourCategory.update({ where: { id: existing.id }, data: { ...data, updatedAt: existing.createdAt } });
      tally.updated.push(c.slug);
    } else {
      await db.tourCategory.create({ data: { ...data, slug: c.slug, isActive: true, createdAt: stamp, updatedAt: stamp } });
      tally.created.push(c.slug);
    }
  }
}

async function seedDestinations(tally: Tally, stamp: Date) {
  for (const [index, d] of DESTINATIONS.entries()) {
    const existing = await db.destination.findUnique({ where: { slug: d.slug }, select: { id: true, createdAt: true, updatedAt: true } });
    if (existing && edited(existing)) {
      tally.skipped.push(d.slug);
      continue;
    }
    const hero = photo(d.hero);
    const images = d.gallery.map((name, sortOrder) => ({ ...photo(name), sortOrder }));
    const data = {
      name: d.name,
      region: d.region,
      summary: d.summary,
      description: d.description,
      attractions: d.attractions,
      bestTimeToVisit: d.bestTimeToVisit,
      latitude: d.latitude,
      longitude: d.longitude,
      heroImageUrl: hero.url,
      heroImageAlt: hero.alt,
      isFeatured: Boolean(d.featured),
      sortOrder: index,
      seoTitle: d.seoTitle,
      seoDescription: d.seoDescription,
    };
    if (existing) {
      await db.destination.update({
        where: { id: existing.id },
        data: {
          ...data,
          ...(PUBLISH ? { status: 'PUBLISHED' as const } : {}),
          images: { deleteMany: {}, create: images },
          updatedAt: existing.createdAt,
        },
      });
      tally.updated.push(d.slug);
    } else {
      await db.destination.create({
        data: {
          ...data,
          slug: d.slug,
          status: PUBLISH ? 'PUBLISHED' : 'DRAFT',
          images: { create: images },
          createdAt: stamp,
          updatedAt: stamp,
        },
      });
      tally.created.push(d.slug);
    }
  }
}

async function seedPackages(tally: Tally, stamp: Date) {
  const categoryRows = await db.tourCategory.findMany({ where: { slug: { in: CATEGORIES.map((c) => c.slug) } }, select: { id: true, slug: true } });
  const destinationRows = await db.destination.findMany({ where: { slug: { in: DESTINATIONS.map((d) => d.slug) } }, select: { id: true, slug: true } });
  const categoryId = new Map(categoryRows.map((c) => [c.slug, c.id]));
  const destinationId = new Map(destinationRows.map((d) => [d.slug, d.id]));

  for (const p of PACKAGES) {
    const existing = await db.tourPackage.findUnique({
      where: { slug: p.slug },
      select: { id: true, createdAt: true, updatedAt: true, publishedAt: true, itinerary: { select: { createdAt: true, updatedAt: true } } },
    });
    // An edit to any itinerary day also counts as a person having worked on the package.
    if (existing && (edited(existing) || existing.itinerary.some(edited))) {
      tally.skipped.push(p.slug);
      continue;
    }

    const hero = photo(p.hero);
    const dayStamp = existing ? existing.createdAt : stamp;
    const itinerary = p.itinerary.map((day, index) => ({
      dayNumber: index + 1,
      title: day.title,
      description: day.description,
      activities: day.activities,
      locations: day.locations,
      accommodation: day.accommodation ?? null,
      meals: day.meals ?? null,
      travelTime: day.travelTime ?? null,
      createdAt: dayStamp,
      updatedAt: dayStamp,
    }));
    const images = p.gallery.map((name, sortOrder) => ({ ...photo(name), sortOrder }));
    const destinations = p.destinations.map((slug, sortOrder) => {
      const id = destinationId.get(slug);
      if (!id) throw new Error(`${p.slug}: destination "${slug}" is not in the database.`);
      return { destinationId: id, sortOrder };
    });

    const data = {
      title: p.title,
      serviceLine: p.serviceLine,
      categoryId: categoryId.get(p.category) ?? null,
      summary: p.summary,
      description: p.description,
      highlights: p.highlights,
      durationDays: p.durationDays,
      durationNights: p.durationNights,
      difficulty: p.difficulty ?? null,
      routeName: p.routeName ?? null,
      travelStyles: p.travelStyles,
      accommodationTiers: p.accommodationTiers,
      minTravelers: p.minTravelers,
      maxTravelers: p.maxTravelers ?? null,
      startLocation: p.startLocation,
      endLocation: p.endLocation,
      included: p.included,
      excluded: p.excluded,
      // No confirmed prices yet: the site shows "Request a quote". This script never writes PackagePricing rows.
      startingPrice: null,
      priceNote: null,
      heroImageUrl: hero.url,
      heroImageAlt: hero.alt,
      isFeatured: Boolean(p.featured),
      seoTitle: p.seoTitle,
      seoDescription: p.seoDescription,
    };

    if (existing) {
      await db.tourPackage.update({
        where: { id: existing.id },
        data: {
          ...data,
          ...(PUBLISH ? { status: 'PUBLISHED' as const, publishedAt: existing.publishedAt ?? stamp } : {}),
          itinerary: { deleteMany: {}, create: itinerary },
          images: { deleteMany: {}, create: images },
          destinations: { deleteMany: {}, create: destinations },
          updatedAt: existing.createdAt,
        },
      });
      tally.updated.push(p.slug);
    } else {
      await db.tourPackage.create({
        data: {
          ...data,
          slug: p.slug,
          status: PUBLISH ? 'PUBLISHED' : 'DRAFT',
          publishedAt: PUBLISH ? stamp : null,
          itinerary: { create: itinerary },
          images: { create: images },
          destinations: { create: destinations },
          createdAt: stamp,
          updatedAt: stamp,
        },
      });
      tally.created.push(p.slug);
    }
  }
}

async function seedFaqs(tally: Tally, stamp: Date) {
  for (const [index, f] of FAQS.entries()) {
    const existing = await db.faq.findFirst({ where: { question: f.question }, select: { id: true, createdAt: true, updatedAt: true } });
    if (existing && edited(existing)) {
      tally.skipped.push(f.question);
      continue;
    }
    const data = { answer: f.answer, category: f.category, sortOrder: index };
    if (existing) {
      await db.faq.update({
        where: { id: existing.id },
        data: { ...data, ...(PUBLISH ? { isPublished: true } : {}), updatedAt: existing.createdAt },
      });
      tally.updated.push(f.question);
    } else {
      await db.faq.create({ data: { ...data, question: f.question, isPublished: PUBLISH, createdAt: stamp, updatedAt: stamp } });
      tally.created.push(f.question);
    }
  }
}

async function seedGuides(tally: Tally, stamp: Date) {
  for (const g of GUIDES) {
    const existing = await db.travelGuide.findUnique({ where: { slug: g.slug }, select: { id: true, createdAt: true, updatedAt: true, publishedAt: true } });
    if (existing && edited(existing)) {
      tally.skipped.push(g.slug);
      continue;
    }
    const cover = photo(g.cover);
    const data = {
      title: g.title,
      excerpt: g.excerpt,
      body: g.body,
      category: g.category,
      coverImageUrl: cover.url,
      coverImageAlt: cover.alt,
      seoTitle: g.seoTitle,
      seoDescription: g.seoDescription,
    };
    if (existing) {
      await db.travelGuide.update({
        where: { id: existing.id },
        data: {
          ...data,
          ...(PUBLISH ? { status: 'PUBLISHED' as const, publishedAt: existing.publishedAt ?? stamp } : {}),
          updatedAt: existing.createdAt,
        },
      });
      tally.updated.push(g.slug);
    } else {
      await db.travelGuide.create({
        data: { ...data, slug: g.slug, status: PUBLISH ? 'PUBLISHED' : 'DRAFT', publishedAt: PUBLISH ? stamp : null, createdAt: stamp, updatedAt: stamp },
      });
      tally.created.push(g.slug);
    }
  }
}

function report(label: string, tally: Tally) {
  const count = (outcome: Outcome) => tally[outcome].length;
  console.log(`  ${label.padEnd(14)} ${String(count('created')).padStart(3)} created  ${String(count('updated')).padStart(3)} refreshed  ${String(count('skipped')).padStart(3)} skipped`);
  for (const name of tally.skipped) console.log(`      skipped (edited by a person): ${name}`);
}

async function main() {
  const warnings = validate();
  if (process.env.SEED_CHECK_ONLY === '1') {
    console.log(
      `Content is consistent: ${CATEGORIES.length} categories, ${DESTINATIONS.length} destinations, ${PACKAGES.length} packages ` +
        `(${PACKAGES.filter((p) => p.featured).length} featured), ${FAQS.length} FAQs, ${GUIDES.length} guides. Nothing was written.`,
    );
    for (const w of warnings) console.log(`  - ${w}`);
    return;
  }
  // One timestamp for the whole run. createdAt and updatedAt are both set to it, which is how a later run
  // can tell that nobody has edited the record since.
  const stamp = new Date();

  const categories = newTally();
  const destinations = newTally();
  const packages = newTally();
  const faqs = newTally();
  const guides = newTally();

  await seedCategories(categories, stamp);
  await seedDestinations(destinations, stamp);
  await seedPackages(packages, stamp);
  await seedFaqs(faqs, stamp);
  await seedGuides(guides, stamp);

  console.log('');
  console.log(`Starter catalog seeded. New records are ${PUBLISH ? 'PUBLISHED (SEED_PUBLISH_CATALOG=1)' : 'DRAFT / unpublished'}.`);
  report('Categories', categories);
  report('Destinations', destinations);
  report('Packages', packages);
  report('FAQs', faqs);
  report('Travel guides', guides);
  console.log('');
  console.log(`  Featured packages: ${PACKAGES.filter((p) => p.featured).length}. Prices: none (every package shows "Request a quote").`);
  console.log('  Testimonials and team members are not seeded: add real ones in the admin.');
  if (!PUBLISH) console.log('  Nothing new is visible on the site yet. Publish in the admin, or re-run with SEED_PUBLISH_CATALOG=1 for a local preview.');
  if (warnings.length > 0) {
    console.log('');
    console.log('  Notes:');
    for (const w of warnings) console.log(`    - ${w}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
