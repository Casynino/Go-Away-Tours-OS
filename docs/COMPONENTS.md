# Shared building blocks: reference for page builders

Code against this file. Everything listed here exists, type-checks and is lint-clean. Read `docs/DESIGN.md` first for
the look, motion and honesty rules. Do not edit any file named here; wrap it locally and report what was missing.

Conventions used below:
- "Server" means a Server Component or server-only module. "Client" means the file starts with `'use client'`.
  Client components can be rendered from a server page; they cannot import server-only modules.
- All text a component shows is passed in as props, already translated, unless the entry says it reads messages itself.
- Dates from the catalog are ISO strings. Money is a string in its own currency. Never convert currencies.

## 0. Page skeleton

The site layout (`src/app/[locale]/(site)/layout.tsx`) already renders the skip link, `Header`, `<main id="content">`,
`Footer`, `TabBar` and the floating `WhatsAppButton`. A page only returns its own sections.

- The header is `position: fixed` and transparent (64px high on phones, 76px from `md`). **Every page must open with
  `PageHero`** (it has the right top padding) or give its first block `pt-28 lg:pt-36`.
- Phone tab-bar room (`pb-tabbar`) is already applied by the layout around `<main>` and the footer. A sticky bottom
  action bar on a detail page must sit above the tab bar itself:
  `fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] md:hidden`.
- The floating WhatsApp button is hidden below `md` (the tab bar's Menu sheet offers WhatsApp there).

```tsx
// src/app/[locale]/(site)/safaris/page.tsx
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { buildMetadata } from '@/lib/seo';

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'services' });
  return buildMetadata({ locale, path: '/safaris', title: t('safaris.metaTitle'), description: t('safaris.metaDescription') });
}

export default async function Page({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('services');
  return (<>{/* PageHero, Sections, QuoteBand */}</>);
}
```

## 1. Design tokens and CSS utilities (`src/app/globals.css`)

Colours (Tailwind names): `night deep forest teal lagoon mist sand paper sun ember ink`. Fonts: `font-display`
(headings; `h1`-`h3` get it automatically), `font-sans`, `font-script`. Easing: `ease-out-soft`.

| Utility | What it does |
| --- | --- |
| `px-safe` `pt-safe` `pb-safe` | Safe-area aware padding. Page gutters are `px-safe lg:px-10`. |
| `pb-tabbar` | Bottom room for the phone tab bar. Already applied by the layout; do not add it again on a page. |
| `eyebrow` | Small caps label above a heading, `sun` coloured. On paper add `!text-teal`. |
| `hairline` | Faint border colour for night surfaces (use with `border`, `border-t`...). |
| `panel` | Translucent dark card surface with a hairline border (admin look; rarely needed on the public site). |
| `field` | Form control style (dark surface). Used by `TextField`. |
| `rise-in` | One-off fade-and-rise on load. Use for above-the-fold entrances; stagger with `style={{ animationDelay: '120ms' }}`. |
| `paper-grain` | Fine grain. Add to an element that already has `bg-paper` or `bg-sand`. |
| `contour-lines` | Teal map contour motif, for paper/sand surfaces. |
| `contour-lines-light` | Pale contour motif, for night/deep/forest surfaces. |
| `hero-scrim` | Gradient over a hero photo or video, tuned for white text in the lower half. |
| `card-scrim` | Gradient over a card photo: dark foot, slightly dark head. |

`paper-grain` and the two contour utilities set `background-image`, so they cannot be combined on one element; layer a
second absolutely positioned `div` if you want both. `Section` already draws grain and contours for you.

Keyframe available to any file: `site-slow-zoom` (slow scale and drift for a full-bleed photo), used as
`motion-safe:animate-[site-slow-zoom_30s_ease-in-out_infinite_alternate]`. Prefer `<KenBurns>` in new code.

## 2. Media library (`src/lib/media.ts`)

```ts
import { PHOTOS, VIDEOS, type PhotoName, type VideoName, type MediaPhoto, type MediaVideo } from '@/lib/media';
// MediaPhoto = { src, alt, width, height, credit }   MediaVideo = { src, poster, alt, portrait? }
```

Alt text describes what is visible and never claims a place. Do not caption a stock photo with a location it may not show.

### PHOTOS keys (all landscape, 2000px wide)

| Key | Shows |
| --- | --- |
| `serengeti-acacia-sunset` | Lone acacia on the savannah at sunset (also the default social image) |
| `serengeti-balloons` | Hot air balloons over a river at sunrise |
| `giraffes-balloon` | Two giraffes on the plains under a balloon |
| `lionesses-grass` | Lionesses resting in long golden grass |
| `jeep-buffalo-herd` | Safari vehicle among a buffalo herd |
| `wildebeest-crossing` | Large wildebeest herd crossing a river |
| `elephants-sunset` | Elephant silhouettes at sunset (used by the footer) |
| `giraffe-golden` | Giraffe and acacias in golden light (default `QuoteBand` photo) |
| `flamingos` | Flamingos wading in a shallow lake |
| `kili-zebras` | Zebras with Kilimanjaro behind |
| `kili-peak` | Snow-capped Kilimanjaro summit above cloud |
| `kili-hikers` | Line of trekkers on a rocky trail |
| `kili-summit-snow` | Climbers crossing a high snowfield |
| `kili-trail` | Footpath through moorland towards a peak |
| `kili-giraffes` | Giraffes and acacias, snow-capped mountain far off |
| `kili-camp-tent` | Tent on rocky ground below the summit |
| `kili-forest` | Kilimanjaro above acacias and a cloud band (used by the phone Menu sheet) |
| `ngorongoro-view` | Wide view over a green crater floor and lake |
| `zebras-plain` | Zebras on a golden grass plain |
| `rhinos` | Two black rhinos in dry grass |
| `lion-pride` | Pride of lions walking through dry grass |
| `zanzibar-beach-palms` | White sand beach, turquoise water, wooden jetty |
| `zanzibar-hammock` | Hammock between palms on a beach |
| `zanzibar-aerial-boat` | Boat on clear turquoise water, from above |
| `zanzibar-turquoise` | Palms and thatched umbrellas along a beach, from above |
| `elephants-river` | Elephant herd crossing a sandy river |
| `leopard-tree` | Leopard resting on a branch |
| `elephant-drinking` | Elephant drinking at a waterhole |
| `stone-town-alley` | Narrow street between old coral-stone buildings |
| `stone-town-aerial` | Historic seafront town from above |
| `manyara-lake` | Calm lake with green hills |
| `manyara-elephant` | Elephant walking out of thick bush |
| `safari-vehicle-road` | Open-roof safari vehicles on a forest track |
| `safari-vehicle-grass` | Safari vehicle crossing golden grassland |
| `dhow-sunset` | Dhow sailing past palms at sunset (used by the header "More" panel) |
| `dhow-silhouette` | Dhow on a calm sea under an orange sunset |
| `sea-turtle` | Sea turtle over a coral reef |

There is no photo of a waterfall, coffee farm, hot spring, market, village or people portrait. Do not stand one in.

### VIDEOS keys (silent loops, 1280x720, about 1 to 2.4 MB each, each with a `.jpg` poster)

| Key | Shows |
| --- | --- |
| `savannah-aerial` | Flying low over golden savannah at dusk |
| `lioness-walk` | Lioness walking a track through tall grass |
| `zebras` | Zebras grazing on green plains |
| `giraffe` | Giraffe feeding from an acacia |
| `zanzibar-coast` | Turquoise water along a palm coast, aerial |
| `elephant-portrait` | Elephant walking under big clouds. **Portrait 720x1280**: use only as `portraitClip` |

There is no Kilimanjaro video. Kilimanjaro pages use a photo hero.

## 3. Media components (`src/components/media/`)

### Photo (server or client)

```ts
import { Photo, type PhotoProps } from '@/components/media/Photo';
type PhotoProps = {
  fill?: boolean; sizes?: string; priority?: boolean; quality?: 45 | 60 | 75;   // default quality 75
  className?: string; width?: number; height?: number;
} & ({ name: PhotoName; alt?: string } | { src: string; alt: string });
```

- `name` uses a `PHOTOS` entry (alt defaults to the stock alt; pass `alt=""` when purely decorative).
- `src` + `alt` is for database images. A `src` with unknown dimensions always fills its parent.
- With `fill`, the parent must be `relative` (or `absolute`) and have a size. Always pass `sizes`.
- Applies `object-cover bg-deep`. Hosts other than local paths and `*.public.blob.vercel-storage.com` are passed through unoptimised.
- Only the first large image on a page gets `priority`.

```tsx
<div className="relative aspect-[4/5] overflow-hidden rounded-[14px]">
  <Photo name="kili-peak" fill sizes="(min-width: 1024px) 40vw, 92vw" className="object-[50%_30%]" />
</div>
<Photo src={pkg.heroImageUrl} alt={pkg.heroImageAlt ?? ''} fill sizes="100vw" priority />
```

### VideoReel (client)

```ts
import { VideoReel, type VideoReelProps } from '@/components/media/VideoReel';
type VideoReelProps = {
  clips: readonly VideoName[];      // play order; the first poster loads with the page
  portraitClip?: VideoName;         // used alone on narrow upright phones
  hold?: number;                    // seconds per clip, default 8
  priority?: boolean;               // eager poster, for a hero
  ticks?: boolean;                  // small progress ticks
  pauseLabel?: string; playLabel?: string;   // defaults 'Pause video' / 'Play video'
  className?: string;
  overlayClassName?: string;        // scrim above the footage, e.g. "hero-scrim"
  controlClassName?: string;        // position of the pause/play button, default bottom right
};
```

Fills its parent: put it in a `relative overflow-hidden` box with a height. Shows the poster first, plays only while
on screen, stays on the poster for reduced motion or data saver. It has a visible pause/play button.

```tsx
const c = await getTranslations('common');
<div className="relative isolate h-[70dvh] overflow-hidden bg-night">
  <VideoReel clips={['savannah-aerial', 'zebras', 'giraffe']} portraitClip="elephant-portrait" priority ticks
    overlayClassName="hero-scrim" pauseLabel={c('video.pause')} playLabel={c('video.play')} />
  <div className="pointer-events-none relative z-10">{/* text; add pointer-events-auto to links */}</div>
</div>
```

### PageHero (server)

```ts
import { PageHero, type PageHeroProps } from '@/components/media/PageHero';
type PageHeroProps = {
  title: string;                        // rendered as the page's only <h1>
  eyebrow?: string; intro?: string;
  note?: string;                        // one short handwritten phrase, hidden on phones, aria-hidden
  size?: 'compact' | 'tall';            // about 52dvh (default) or 78dvh
  photo?: PhotoName;                    // stock photo
  imageUrl?: string | null; imageAlt?: string | null;   // database photo; wins over `photo`
  imageClassName?: string;              // e.g. "object-[50%_30%]"
  clips?: readonly VideoName[]; portraitClip?: VideoName;   // video instead of a photo; wins over both
  pauseLabel?: string; playLabel?: string;
  breadcrumb?: ReactNode; actions?: ReactNode; children?: ReactNode;   // children sit under the intro
  className?: string;
};
```

Background order: `clips`, then `imageUrl`, then `photo`, then a drawn contour surface. Photos get a slow Ken Burns
drift and the `hero-scrim`. Content enters with `rise-in`. Top padding already clears the fixed header.

```tsx
<PageHero
  size="tall" photo="kili-peak" imageClassName="object-[50%_35%]"
  eyebrow={t('kili.eyebrow')} title={t('kili.title')} intro={t('kili.intro')} note="pole pole"
  breadcrumb={<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: t('kili.title') }]} />}
  actions={<ButtonLink href="/plan-your-trip">{nav('plan')}</ButtonLink>}
/>
```

## 4. Motion kit (`src/components/motion/`)

All of it only animates `transform`, `opacity` and `clip-path`, and switches off under `prefers-reduced-motion`.

**Reveal and RevealImage do not animate anything already on screen when the page loads.** Elements render visible and
are hidden only if they are still below the fold when the script runs. For above-the-fold entrances use `rise-in`.

### Reveal (client)

```ts
import { Reveal, type RevealProps } from '@/components/motion/Reveal';
type RevealProps = {
  children: ReactNode;
  as?: 'div' | 'section' | 'article' | 'header' | 'footer' | 'figure' | 'ul' | 'ol' | 'li' | 'p' | 'span' | 'h2' | 'h3';
  delay?: number;   // milliseconds, default 0
  y?: number;       // pixels travelled, default 18
  className?: string; id?: string;
};
```

```tsx
<ul className="grid gap-6 lg:grid-cols-12">
  {items.map((item, i) => (
    <Reveal as="li" key={item.id} delay={i * 90} className="lg:col-span-4">…</Reveal>
  ))}
</ul>
```

### RevealImage (client)

```ts
import { RevealImage, type RevealImageProps } from '@/components/motion/RevealImage';
type RevealImageProps = { children: ReactNode; from?: 'bottom' | 'left' | 'right'; delay?: number; className?: string };
```

The wrapper is `relative overflow-hidden` and needs a size from `className`. The child should be `<Photo fill />`.

```tsx
<RevealImage from="left" className="aspect-[4/5] rounded-[14px]">
  <Photo name="leopard-tree" fill sizes="(min-width: 1024px) 38vw, 92vw" />
</RevealImage>
```

### KenBurns (server, pure CSS)

```ts
import { KenBurns, type KenBurnsProps } from '@/components/motion/KenBurns';
type KenBurnsProps = { children: ReactNode; toward?: 'left' | 'right' | 'up' | 'centre'; duration?: number; className?: string };
// defaults: toward 'left', duration 26 (seconds per pass)
```

Renders `absolute inset-0`; place it in a `relative overflow-hidden` box.

```tsx
<div className="relative h-[60dvh] overflow-hidden">
  <KenBurns toward="right"><Photo name="ngorongoro-view" fill sizes="100vw" /></KenBurns>
</div>
```

### Parallax (client)

```ts
import { Parallax, type ParallaxProps } from '@/components/motion/Parallax';
type ParallaxProps = { children: ReactNode; speed?: number; className?: string };   // speed default 0.12, keep within -0.3..0.3
```

Moves relative to its parent's position on screen. For a decorative layer only; give the layer extra height
(for example `-inset-y-[12%]`) so no edge shows.

```tsx
<section className="relative isolate overflow-hidden">
  <Parallax speed={0.1} className="absolute inset-x-0 -inset-y-[12%] -z-10">
    <Photo name="elephants-river" fill sizes="100vw" alt="" />
  </Parallax>
  …
</section>
```

### Marquee (server, pure CSS)

```ts
import { Marquee, type MarqueeProps } from '@/components/motion/Marquee';
type MarqueeProps = { children: ReactNode; duration?: number; reverse?: boolean; fade?: boolean; className?: string };
// defaults: duration 48 (seconds per loop), reverse false, fade true
```

Children are rendered twice (the copy is `aria-hidden`), so give them horizontal margin, not `gap`.

```tsx
<Marquee duration={60} className="border-y hairline py-5">
  {destinations.map((d) => <span key={d.slug} className="mx-7 font-display text-3xl text-paper/80">{d.name}</span>)}
</Marquee>
```

### Rail (client)

```ts
import { Rail, type RailProps } from '@/components/motion/Rail';
type RailProps = {
  children: ReactNode;          // each child is wrapped in its own <li>
  label: string;                // accessible name, translated
  prevLabel?: string; nextLabel?: string;   // defaults 'Previous' / 'Next'
  itemClassName?: string;       // slide width, default 'w-[82%] sm:w-[46%] lg:w-[31%]'
  gapClassName?: string;        // default 'gap-4 lg:gap-6'
  bleed?: boolean;              // run past the page gutters to the screen edges
  progress?: boolean;           // thin position bar
  tone?: 'night' | 'paper';     // default 'night'
  className?: string;
};
```

Scroll-snap track: free swipe on touch, prev/next buttons on mouse devices, arrow keys when focused. Pass a `key` on
each child. Use it for card collections on phones instead of tall stacks.

```tsx
<Rail label={t('featuredLabel')} prevLabel={c('carousel.previous')} nextLabel={c('carousel.next')} progress bleed>
  {packages.map((pkg) => <PackageCard key={pkg.id} package={pkg} … />)}
</Rail>
```

### observe.ts (client helpers, for your own client components)

```ts
import { observe, prefersReducedMotion, revealOnScroll, type ObserveOptions } from '@/components/motion/observe';
observe(el: Element, handler: (entry: IntersectionObserverEntry) => void, options?: { rootMargin?: string; threshold?: number }): () => void
prefersReducedMotion(): boolean                    // false on the server
revealOnScroll(el: HTMLElement, attribute: string, rootMargin?: string): () => void
```

`observe` shares one IntersectionObserver per option set; call the returned function in the effect cleanup.

## 5. Catalog components (`src/components/catalog/`)

The card data types are structural. `PackageCardData`, `PackageDetail`, `DestinationCardData`, `DestinationDetail`
and `PackageDetail['destinations'][number]` from `@/lib/catalog` can be passed straight in with no cast (checked with
the compiler).

### PriceTag (server or client)

```ts
import { PriceTag, type PriceTagProps } from '@/components/catalog/PriceTag';
type PriceTagProps = {
  price: string | null; currency: string | null;
  fromLabel: string; quoteLabel: string;
  locale?: string;                 // default 'en'
  tone?: 'night' | 'paper';        // default 'night'
  size?: 'sm' | 'md' | 'lg';       // default 'md'
  className?: string;
};
```

Shows "from US$1,850" only when `price` is a positive number with a currency. Otherwise it shows `quoteLabel`.
This is the only place a price should be printed on a card or hero.

```tsx
<PriceTag price={pkg.startingPrice} currency={pkg.startingCurrency} fromLabel={m('from')} quoteLabel={m('requestQuote')}
  locale={locale} tone="paper" size="lg" />
```

### PackageCard (server or client)

```ts
import { PackageCard, type PackageCardProps, type PackageCardPackage } from '@/components/catalog/PackageCard';
type PackageCardProps = {
  package: PackageCardPackage;     // pass a PackageCardData
  durationLabel: string;           // required: formatDuration(...)
  typeLabel?: string;              // translated service line; falls back to the category name
  difficultyLabel?: string;
  fromLabel: string; quoteLabel: string;
  locale?: string;                 // default 'en'; pass the page locale so the price is formatted correctly
  layout?: 'tall' | 'wide';        // tall = 4/5 portrait (default); wide = 16/10 from sm and shows the summary
  heading?: 'h2' | 'h3' | 'h4';    // default 'h3'
  sizes?: string; priority?: boolean; className?: string;
};
```

The whole card is one link to `/tours/<slug>`. It sets its own aspect ratio; give it a width through the grid or `Rail`.

```tsx
const m = await getTranslations('meta');
<PackageCard
  package={pkg}
  durationLabel={formatDuration(pkg.durationDays, pkg.durationNights, locale)}
  typeLabel={m(SERVICE_LINE_KEYS[pkg.serviceLine])}
  difficultyLabel={pkg.difficulty ? m(DIFFICULTY_KEYS[pkg.difficulty]) : undefined}
  fromLabel={m('from')} quoteLabel={m('requestQuote')} locale={locale}
/>
```

### DestinationCard (server or client)

```ts
import { DestinationCard, type DestinationCardProps, type DestinationCardDestination } from '@/components/catalog/DestinationCard';
type DestinationCardProps = {
  destination: DestinationCardDestination;   // pass a DestinationCardData
  index?: number;                  // printed as "02" in the corner; leave out to hide
  countLabel?: string;             // e.g. "4 trips"; shown only when packageCount > 0
  heading?: 'h2' | 'h3' | 'h4';    // default 'h3'
  sizes?: string; priority?: boolean; className?: string;
};
```

One link to `/destinations/<slug>`, aspect 3/4.

```tsx
{destinations.map((d, i) => (
  <DestinationCard key={d.slug} destination={d} index={i + 1} countLabel={m('tripCount', { count: d.packageCount })} />
))}
```

### TanzaniaMap (client)

```ts
import { TanzaniaMap, type TanzaniaMapProps, type MapDestination, type MapPlaceLabels } from '@/components/catalog/TanzaniaMap';
type TanzaniaMapProps = {
  destinations: MapDestination[];  // pass DestinationCardData[] (or PackageDetail['destinations'])
  exploreLabel: string;            // link text on the detail card
  mapLabel?: string;               // default 'Map of Tanzania'
  listLabel?: string;              // default 'Destinations'
  placeLabels?: Partial<MapPlaceLabels>;   // victoria, tanganyika, nyasa, ocean, zanzibar, pemba, mafia
  heading?: 'h2' | 'h3' | 'h4';    // heading level of the selected place, default 'h3'
  className?: string;
};
```

Designed for a night section. A destination with no coordinates (or off the map) appears in the list with no pin.
Pins are 32px on phones; the swipe row of place names under the map is the 44px route. The outline is illustrative.

```tsx
const c = await getTranslations('common');
<Section tone="night">
  <TanzaniaMap
    destinations={await listDestinations()}
    exploreLabel={c('map.explore')} mapLabel={c('map.label')} listLabel={c('map.list')}
    placeLabels={{ victoria: c('map.victoria'), tanganyika: c('map.tanganyika'), nyasa: c('map.nyasa'), ocean: c('map.ocean'),
      zanzibar: c('map.zanzibar'), pemba: c('map.pemba'), mafia: c('map.mafia') }}
  />
</Section>
```

`tanzania-geo.ts` exports `project(lon, lat): { x, y }`, `isOnMap(lon, lat)`, `MAP_SIZE` and the SVG paths, if a page
needs to draw a route line in the same projection.

## 6. Site components (`src/components/site/`)

`Header`, `Footer`, `TabBar`, `LocaleSwitcher` and the floating `WhatsAppButton` are mounted by the layout. Do not
render them on a page.

### Section (server or client)

```ts
import { Section, type SectionTone } from '@/components/site/Section';
type Props = {
  tone?: 'night' | 'deep' | 'paper' | 'sand';   // default 'night'
  space?: 'none' | 'md' | 'lg';                 // vertical padding, default 'lg'
  bleed?: boolean;       // no max width or gutters: children run edge to edge
  texture?: boolean;     // default true: grain on paper/sand, contour rings on every tone
  as?: 'section' | 'div' | 'aside';
  id?: string; labelledBy?: string; className?: string; innerClassName?: string;
  children: ReactNode;
};
```

Gives the right surface, text colour, `max-w-7xl`, `px-safe lg:px-10`. It is `relative isolate overflow-clip`.

```tsx
<Section tone="paper" labelledBy="routes-heading">
  <SectionHeading id="routes-heading" tone="paper" eyebrow={t('routes.eyebrow')} title={t('routes.title')} />
  …
</Section>
```

### SectionHeading (server or client)

```ts
import { SectionHeading } from '@/components/site/SectionHeading';
type Props = {
  eyebrow?: string; title: ReactNode; intro?: ReactNode;
  note?: string;                                  // one short handwritten phrase
  action?: { href: string; label: string };       // underlined arrow link (locale-aware)
  align?: 'left' | 'center' | 'split';            // split: title left (7 cols), intro + action right (4 cols)
  tone?: 'night' | 'paper';                       // default 'night'; use 'paper' on paper and sand
  as?: 'h1' | 'h2' | 'h3';                        // default 'h2'
  id?: string; className?: string;
};
```

```tsx
<SectionHeading align="split" eyebrow={t('eyebrow')} title={t('title')} intro={t('intro')}
  action={{ href: '/tours', label: t('viewAll') }} />
```

### ButtonLink (server or client)

```ts
import { ButtonLink } from '@/components/site/ButtonLink';
// Props: everything the locale-aware Link takes (href, …) plus
//   variant?: 'primary' | 'secondary' | 'ghost'   (default 'primary': sun on night)
//   size?: 'md' | 'sm'    tone?: 'night' | 'paper'    className?: string
```

Use `tone="paper"` on light sections (primary becomes teal). For a real `<button>` use `Button` (section 9).

```tsx
<ButtonLink href={`/request-quote?tour=${pkg.slug}`}>{m('requestQuote')}</ButtonLink>
<ButtonLink href="/tours" variant="secondary" tone="paper">{t('viewAll')}</ButtonLink>
```

### Breadcrumbs (server or client; reads `common.breadcrumbs` itself)

```ts
import { Breadcrumbs, type Crumb } from '@/components/site/Breadcrumbs';
type Crumb = { label: string; href?: string };
// Props: { items: Crumb[]; tone?: 'night' | 'paper'; className?: string }
```

The last item is the current page and is never a link. Pair it with `breadcrumbLd` for search engines.

```tsx
<Breadcrumbs items={[{ label: m('breadcrumbHome'), href: '/' }, { label: nav('tours'), href: '/tours' }, { label: pkg.title }]} />
```

### QuoteBand (async server component; reads `common.quoteBand` itself)

```ts
import { QuoteBand } from '@/components/site/QuoteBand';
// Props: { photo?: PhotoName (default 'giraffe-golden'); eyebrow?; title?; intro?; note?; tourSlug?: string; className? }
```

The closing band of a page: full-bleed photo and two links, "Plan your trip" (`/plan-your-trip`) and "Request a
quote" (`/request-quote`, or `/request-quote?tour=<slug>` when `tourSlug` is given). Its heading is an `h2`.
Do not use it on `/plan-your-trip` or `/request-quote` themselves.

```tsx
<QuoteBand photo="kili-camp-tent" tourSlug={pkg.slug} />
```

### WhatsAppButton (async server component)

```ts
import { WhatsAppButton } from '@/components/site/WhatsAppButton';
// Props: { variant?: 'floating' | 'inline' (default 'floating'); tone?: 'night' | 'paper'; message?: string; label?: string; className? }
```

Renders nothing until a WhatsApp number is saved in Settings. On a page use `variant="inline"` only.

```tsx
<WhatsAppButton variant="inline" tone="paper" message={t('whatsappAbout', { title: pkg.title })} />
```

### nav.ts

```ts
import { ROUTES, isActivePath, type NavKey } from '@/components/site/nav';
// ROUTES: home '/', safaris, kilimanjaro, zanzibar, destinations, dayTrips '/day-trips', tours, travelGuide '/travel-guide',
//         about, team, faq, reviews '/testimonials', contact, plan '/plan-your-trip', requestQuote '/request-quote'
isActivePath(pathname: string, href: string): boolean   // pathname without the language prefix
```

Link labels for these routes are in the `nav` namespace under the same keys (`nav('safaris')`, `nav('plan')`...).

### Footer newsletter slot

`Footer` accepts `children` for a newsletter form, but the layout renders `<Footer />` with nothing in it and a page
cannot inject into its layout. Whoever builds the newsletter form must report it so the layout can mount it.

## 7. Links and languages

```ts
import { Link, redirect, usePathname, useRouter, getPathname } from '@/i18n/navigation';
import { routing, type AppLocale } from '@/i18n/routing';   // locales ['en','fr','de','es'], default 'en' with no prefix
```

Always use this `Link` on the public site and write hrefs without a language prefix (`href="/tours"`).

Shared strings other owners may read (same keys in all four languages):

| Namespace | Keys |
| --- | --- |
| `meta` | `siteName`, `breadcrumbHome`, `requestQuote`, `from`, `tripCount` (`{count}` plural), `pageOf` (`{page}`, `{pageCount}`), `defaultImageAlt`, `enums.serviceLine.*`, `enums.difficulty.*`, `enums.travelStyle.*`, `enums.accommodationTier.*` |
| `common` | `carousel.previous`, `carousel.next`, `video.pause`, `video.play`, `map.label`, `map.list`, `map.explore`, `map.victoria`, `map.tanganyika`, `map.nyasa`, `map.ocean`, `map.zanzibar`, `map.pemba`, `map.mafia`, `whatsapp.label`, `whatsapp.greeting` (`{name}`), `breadcrumbs`, `language`, `skipToContent`, `quoteBand.*` |
| `nav` | one label per `ROUTES` key, plus `plan`, `planShort`, `menu`, `more`... |

Page-specific text goes in the owner's own namespace file, in all four languages with identical keys.

## 8. Data: `src/lib/catalog.ts` (server only)

Every public read goes through here. Only published rows are returned. Results are cached for an hour and by tag
(`CATALOG_TAG = 'catalog'`, `CONTENT_TAG = 'content'`); free-text searches are not cached. Database text is English.

```ts
import {
  getFeaturedPackages, listPackages, getPackageBySlug, getRelatedPackages, listCategories,
  listDestinations, getDestinationBySlug, listTestimonials, listFaqs, listGuides, getGuideBySlug,
  listTeam, getContentBlock, getAllPublishedSlugs, DEFAULT_PER_PAGE, CATALOG_TAG, CONTENT_TAG,
  type PackageCardData, type PackageDetail, type DestinationCardData, type DestinationDetail, type CategoryData,
  type ItineraryDayData, type PackageDestinationData, type OptionalActivityData, type PricingRuleData,
  type AvailabilityData, type CatalogImage, type TestimonialData, type FaqData, type FaqGroup,
  type GuideCardData, type GuideDetail, type TeamMemberData, type Paginated, type PackageFilters,
} from '@/lib/catalog';
```

### Functions

| Function | Returns | Notes |
| --- | --- | --- |
| `getFeaturedPackages(limit = 6)` | `Promise<PackageCardData[]>` | Featured and published, newest first. Max 48. |
| `listPackages(filters?: PackageFilters)` | `Promise<Paginated<PackageCardData>>` | Order: featured first, then shorter trips, then title. |
| `getPackageBySlug(slug)` | `Promise<PackageDetail \| null>` | Null when missing or unpublished: call `notFound()`. |
| `getRelatedPackages(pkg, limit = 3)` | `Promise<PackageCardData[]>` | Pass the `PackageDetail`. Same service line first, then shared destinations. Max 12. |
| `listCategories(serviceLine?)` | `Promise<CategoryData[]>` | Active categories; `packageCount` may be 0 (hide empty ones in filters). |
| `listDestinations({ featuredOnly?, limit? })` | `Promise<DestinationCardData[]>` | Staff order. Not paginated. |
| `getDestinationBySlug(slug)` | `Promise<DestinationDetail \| null>` | Includes gallery and the published packages that visit it. |
| `listTestimonials({ featuredOnly?, page?, perPage? })` | `Promise<Paginated<TestimonialData>>` | Empty today. Empty means leave the section out. |
| `listFaqs()` | `Promise<FaqGroup[]>` | `{ category, items }`; `category` is `''` for uncategorised. |
| `listGuides({ page?, perPage? })` | `Promise<Paginated<GuideCardData>>` | Newest first. |
| `getGuideBySlug(slug)` | `Promise<GuideDetail \| null>` | `body` is plain paragraphs separated by blank lines. |
| `listTeam()` | `Promise<TeamMemberData[]>` | Empty today. Real people only. |
| `getContentBlock(key, locale)` | `Promise<Prisma.JsonValue \| null>` | Raw JSON, falls back to English. Validate the shape with zod. |
| `getAllPublishedSlugs()` | `Promise<{ packages, destinations, guides }>` | Each a `{ slug, updatedAt }[]`. For `generateStaticParams`. |

```ts
type Paginated<T> = { items: T[]; total: number; page: number; pageCount: number };   // pageCount is at least 1
type PackageFilters = {
  serviceLine?: ServiceLine; categorySlug?: string; destinationSlug?: string;
  difficulty?: Difficulty; travelStyle?: TravelStyle;
  q?: string;                    // title, summary, route name, destination names; trimmed to 80 chars
  page?: number; perPage?: number;   // default 12, capped at 48
};
```

Enums come from `@prisma/client`: `ServiceLine` = `SAFARI | KILIMANJARO | ZANZIBAR | CULTURAL_ADVENTURE | DAY_TRIP`,
`Difficulty` = `EASY | MODERATE | CHALLENGING | STRENUOUS`, `TravelStyle` = `PRIVATE | GROUP`,
`AccommodationTier` = `BUDGET | STANDARD | MID_RANGE | LUXURY`, `Currency` = `USD | EUR | GBP | TZS`.
Query-string values are untrusted: check them against the enum before passing them to `listPackages`.

```tsx
const sp = await searchParams;
const line = typeof sp.type === 'string' && sp.type in SERVICE_LINE_KEYS ? (sp.type as ServiceLine) : undefined;
const { items, total, page, pageCount } = await listPackages({ serviceLine: line, page: Number(sp.page) || 1 });
```

### Types

```ts
type PackageCardData = {
  id: string; slug: string; title: string; summary: string | null;
  serviceLine: ServiceLine; categoryName: string | null; categorySlug: string | null;
  durationDays: number; durationNights: number | null;
  difficulty: Difficulty | null; routeName: string | null; travelStyles: TravelStyle[];
  startingPrice: string | null;        // null = no confirmed price = "Request a quote"
  startingCurrency: Currency;
  heroImageUrl: string | null; heroImageAlt: string | null;
  isFeatured: boolean;
  destinationNames: string[];          // published destinations, in visiting order
};

type PackageDetail = PackageCardData & {
  categoryId: string | null; description: string | null; highlights: string[];
  accommodationTiers: AccommodationTier[];
  minTravelers: number; maxTravelers: number | null;
  startLocation: string | null; endLocation: string | null;
  included: string[]; excluded: string[]; priceNote: string | null;
  isBookable: boolean; seoTitle: string | null; seoDescription: string | null;
  publishedAt: string | null; updatedAt: string;
  itinerary: ItineraryDayData[];       // ordered by dayNumber
  images: CatalogImage[];              // { url, alt }[] ; may be empty
  destinations: PackageDestinationData[];
  optionalActivities: OptionalActivityData[];
  pricing: PricingRuleData[];          // active rules only; empty today
  availability: AvailabilityData[];    // open, future, not full; empty today
};

type ItineraryDayData = {
  dayNumber: number; title: string; description: string | null;
  activities: string[]; locations: string[];
  accommodation: string | null; meals: string | null; travelTime: string | null;
  imageUrl: string | null; imageAlt: string | null;
};
type PackageDestinationData = { slug; name; region; summary; heroImageUrl; heroImageAlt; latitude: number | null; longitude: number | null };
type OptionalActivityData = { id: string; name: string; description: string | null; price: string | null; currency: Currency | null };
type PricingRuleData = {
  id: string; label: string | null; currency: Currency; basis: PricingBasis;
  travelStyle: TravelStyle | null; accommodationTier: AccommodationTier | null;
  minPax: number | null; maxPax: number | null; adultPrice: string; childPrice: string | null;
  seasonName: string | null; seasonStart: string | null; seasonEnd: string | null;
};
type AvailabilityData = { id: string; startDate: string; endDate: string; spotsTotal: number | null; spotsLeft: number | null; note: string | null };

type DestinationCardData = {
  slug: string; name: string; region: string | null; summary: string | null;
  heroImageUrl: string | null; heroImageAlt: string | null;
  latitude: number | null; longitude: number | null;
  isFeatured: boolean; packageCount: number;
};
type DestinationDetail = DestinationCardData & {
  description: string | null; attractions: string[]; bestTimeToVisit: string | null;
  seoTitle: string | null; seoDescription: string | null; updatedAt: string;
  images: CatalogImage[]; packages: PackageCardData[];
};
type CategoryData = { slug: string; name: string; serviceLine: ServiceLine; description: string | null; imageUrl: string | null; packageCount: number };

type TestimonialData = {
  id: string; travelerName: string; country: string | null; tripLabel: string | null;
  rating: number | null;               // 1 to 5 or null; never invent one
  quote: string; photoUrl: string | null; travelDate: string | null; isFeatured: boolean;
  package: { slug: string; title: string } | null;
};
type FaqData = { id: string; question: string; answer: string };
type FaqGroup = { category: string; items: FaqData[] };
type GuideCardData = { slug: string; title: string; excerpt: string | null; coverImageUrl: string | null; coverImageAlt: string | null; category: string | null; publishedAt: string | null };
type GuideDetail = GuideCardData & { body: string; seoTitle: string | null; seoDescription: string | null; updatedAt: string };
type TeamMemberData = { id: string; name: string; roleTitle: string; bio: string | null; photoUrl: string | null };
```

### What is in the local database now (seeded, all published)

- 20 packages (6 featured), 90 itinerary days, 8 destinations (all with coordinates), 29 categories, 6 FAQs in 4
  groups ("Before you travel", "When to go", "Kilimanjaro", "On your trip"), 3 guides.
- **No prices** (every `startingPrice` is null, `pricing` is empty), **no departures**, **no testimonials**, **no team
  members**. Pages must look complete in that state.
- Two packages have thin galleries: `materuni-waterfalls-coffee-tour` (1 image) and
  `kikuletwa-chemka-hot-springs-day-trip` (0 images). A gallery section must cope with 0 or 1 image.
- `arusha-national-park-day-trip` and the Chemka trip have no linked destination (`destinations` is empty).
- `maxTravelers` is null on every package except the honeymoon one.
- Destination slugs: `serengeti-national-park`, `ngorongoro-crater`, `tarangire-national-park`, `lake-manyara`,
  `mount-kilimanjaro`, `zanzibar`, `mkomazi-national-park`, `nyerere-national-park`.
- Category slugs. Safari: `budget-safaris`, `standard-safaris`, `mid-range-safaris`, `luxury-safaris`,
  `private-safaris`, `group-joining-safaris`, `fly-in-safaris`, `great-migration-safaris`, `photographic-safaris`,
  `family-safaris`, `honeymoon-safaris`. Kilimanjaro: `lemosho-route`, `machame-route`, `marangu-route`,
  `rongai-route`, `umbwe-route`. Zanzibar: `zanzibar-beach-holidays`, `zanzibar-excursions`, `zanzibar-island-tours`,
  `zanzibar-snorkeling-marine`, `zanzibar-honeymoon`, `safari-beach-combo`. Culture and adventure: `cultural-tours`,
  `community-experiences`, `walking-safaris`, `hot-air-balloon-safaris`, `photography-tours`, `tailor-made-trips`.
  Day trips: `day-trips-from-moshi`. Many categories have no package yet.
- Guide slugs: `best-time-to-visit-tanzania`, `choosing-a-kilimanjaro-route`, `zanzibar-after-safari`.

Never hardcode these slugs in a page as content; they are listed so you know what to test with.

## 9. Formatting: `src/lib/format.ts` (server or client)

```ts
import {
  formatPrice, formatDuration, formatDate, formatDateRange, isoDate, TIME_ZONE,
  SERVICE_LINE_KEYS, DIFFICULTY_KEYS, TRAVEL_STYLE_KEYS, ACCOMMODATION_TIER_KEYS,
  SERVICE_LINE_LABELS, DIFFICULTY_LABELS, TRAVEL_STYLE_LABELS, ACCOMMODATION_TIER_LABELS, SERVICE_LINE_PATHS,
} from '@/lib/format';

formatPrice(amount: string | number, currency: string, locale: string): string | null   // null = not a number: show the quote label
formatDuration(days: number, nights?: number | null, locale = 'en'): string             // "6 days" or "6 days / 5 nights"
formatDate(value: Date | string | number, locale: string, style?: 'long' | 'medium' | 'short' | 'monthYear'): string   // default 'medium': "14 Feb 2027"; '' if invalid
formatDateRange(start, end, locale: string): string                                     // "14 – 20 Feb 2027"
isoDate(value): string                                                                  // "2027-02-14", for <time dateTime>
```

Dates are shown in Tanzania time. `formatPrice` does not check for zero; use `PriceTag`, which does.
The `*_KEYS` maps give message keys in the `meta` namespace; the `*_LABELS` maps are English, for the admin only.
`SERVICE_LINE_PATHS[line]` is that service line's landing page (`CULTURAL_ADVENTURE` maps to `/tours`).

```tsx
const m = await getTranslations('meta');
<p>{m(SERVICE_LINE_KEYS[pkg.serviceLine])} · {formatDuration(pkg.durationDays, pkg.durationNights, locale)}</p>
<time dateTime={isoDate(guide.publishedAt)}>{formatDate(guide.publishedAt, locale, 'long')}</time>
```

## 10. SEO: `src/lib/seo.ts` and `JsonLd`

```ts
import {
  buildMetadata, organizationLd, breadcrumbLd, touristTripLd, faqPageLd, articleLd,
  absoluteUrl, localizedPath, languageAlternates, assetUrl, siteUrl, SITE_NAME,
  type BuildMetadataInput, type BreadcrumbItem, type JsonLdData,
} from '@/lib/seo';
import { JsonLd } from '@/components/seo/JsonLd';

type BuildMetadataInput = {
  locale: string;
  path: string;                 // without language prefix: '/tours/lemosho-8-days'; '/' for home
  title: string;                // bare page title; the layout template appends the company name. '/' uses it as written.
  description: string;          // trimmed to about 160 characters
  image?: string | null; imageAlt?: string | null;   // /public path or full URL; falls back to a site photo
  noindex?: boolean;
  type?: 'website' | 'article'; publishedTime?: string | null; modifiedTime?: string | null;
};
buildMetadata(input): Metadata                                   // canonical, hreflang, Open Graph, Twitter card
organizationLd(settings: Settings): JsonLdData
breadcrumbLd(items: { name: string; url: string }[]): JsonLdData // url absolute, or a path that already has its language prefix
touristTripLd(pkg: PackageDetail, url: string): JsonLdData       // writes an Offer only when a real starting price exists
faqPageLd(faqs: { question: string; answer: string }[]): JsonLdData | null
articleLd(guide: GuideDetail, url: string): JsonLdData
absoluteUrl(locale: string, path: string): string                // full URL of a page in one language
localizedPath(locale: string, path: string): string              // '/tours' or '/fr/tours'
// <JsonLd data={object | null | array of them} /> renders nothing when empty.
```

```tsx
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const pkg = await getPackageBySlug(slug);
  if (!pkg) return {};
  return buildMetadata({ locale, path: `/tours/${slug}`, title: pkg.seoTitle ?? pkg.title,
    description: pkg.seoDescription ?? pkg.summary ?? pkg.title, image: pkg.heroImageUrl, imageAlt: pkg.heroImageAlt });
}
// in the page:
const url = absoluteUrl(locale, `/tours/${pkg.slug}`);
<JsonLd data={[
  touristTripLd(pkg, url),
  breadcrumbLd([{ name: m('breadcrumbHome'), url: absoluteUrl(locale, '/') }, { name: nav('tours'), url: absoluteUrl(locale, '/tours') }, { name: pkg.title, url }]),
]} />
```

`src/app/sitemap.ts` and `robots.ts` already cover every static route in section 6 of DESIGN.md plus every published
package, destination and guide in all four languages. No page needs to touch them.

## 11. Settings, forms, references

### Settings (`src/lib/settings.ts`, server only)

```ts
import { getSettings, whatsappLink, type Settings } from '@/lib/settings';
const settings = await getSettings();
// settings.company: { name, tagline, phone, whatsapp, email, address, openingHours }  ('' = not provided: hide the control)
// settings.social:  { instagram, facebook, tiktok, youtube, x, tripadvisor }          ('' = hide)
// settings.commerce: { defaultCurrency, enabledCurrencies }   settings.site: { enabledLocales, notifyEmails }
whatsappLink(settings, message?): string | null
```

### Forms (`src/components/ui/form.tsx` client, `Button.tsx`, `src/lib/validation.ts`, `src/lib/rate-limit.ts`)

```ts
import { useFormAction, TextField, SubmitButton, FormMessage, type FormState } from '@/components/ui/form';
import { Button, buttonClass } from '@/components/ui/Button';
import { emailField, formErrors } from '@/lib/validation';
import { rateLimit, clientIp } from '@/lib/rate-limit';

type FormState = { ok?: boolean; message?: string; errors?: Record<string, string>; values?: Record<string, string> };
useFormAction(action: (prev: FormState, formData: FormData) => Promise<FormState>): { state, onSubmit, pending }
// TextField: all <input> props plus { label: string; name: string; hint?: string; error?: string }
// SubmitButton: { children; pending?; variant?; size?; className? }     FormMessage: { state; className? }
// Button: <button> props plus variant 'primary' | 'secondary' | 'ghost' | 'danger', size 'md' | 'sm'
rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean>   // true = still allowed
formErrors(zodError, message?): FormState
```

`TextField`, the `field` utility and `Button` are styled for **night** surfaces (pale label, dark input). Put public
forms on a night or deep panel, or build a local paper-toned field in your own folder. There is no shared textarea,
select or checkbox: build those locally with the `field` class.

```tsx
'use client';
const form = useFormAction(sendInquiry);
<form onSubmit={form.onSubmit} noValidate>
  <TextField label={t('name')} name="name" autoComplete="name" defaultValue={form.state.values?.name} error={form.state.errors?.name} />
  <input type="text" name="company_site" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />  {/* honeypot */}
  <FormMessage state={form.state} />
  <SubmitButton pending={form.pending}>{t('send')}</SubmitButton>
</form>
```

```ts
'use server';
export async function sendInquiry(_prev: FormState, formData: FormData): Promise<FormState> {
  if (formData.get('company_site')) return { ok: true, message: '…' };                 // bot: pretend it worked
  if (!(await rateLimit(`inquiry:${await clientIp()}`, 5, 3600))) return { ok: false, message: '…' };
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return formErrors(parsed.error);
  …
}
```

### References (`src/lib/references.ts`, server only)

```ts
import { REFERENCE_PREFIXES, createReference, withUniqueReference } from '@/lib/references';
// REFERENCE_PREFIXES = { booking: 'GA-B', inquiry: 'GA-Q', quotation: 'GA-QT' }
createReference(prefix): string                                   // 'GA-Q-7K3Q9X'
withUniqueReference<T>(prefix, create: (reference: string) => Promise<T>, attempts = 5): Promise<T>   // retries on P2002
```

```ts
const inquiry = await withUniqueReference(REFERENCE_PREFIXES.inquiry, (reference) =>
  db.inquiry.create({ data: { reference, ...data } }));
```

A submitted form is only ever an inquiry; nothing is confirmed automatically.

## 12. Brand (`src/components/brand/`)

```ts
import { Logo } from '@/components/brand/Logo';     // { tone?: 'white' | 'teal'; className? (default 'h-16 w-auto'); priority? }
import { Scene } from '@/components/brand/Scene';   // { dim?: boolean; lively?: boolean }
```

`Scene` is the drawn dusk backdrop for staff screens and the 404 page (`dim` = calm, default = birds and animals,
`lively` = the full sign-in scene). The public pages use photography and video instead; do not put `Scene` behind them.

## 13. Small helpers

```ts
import { cn } from '@/lib/cn';                       // cn('a', cond && 'b') joins class names; it does not merge Tailwind conflicts
import { LOCALE_LABELS, ALL_LOCALES } from '@/lib/locales';
```

Because `cn` does not resolve conflicts, a class you pass in `className` does not override a conflicting class the
component already sets. Use the component's own props (`tone`, `size`, `layout`) first; `!` variants as a last resort.
