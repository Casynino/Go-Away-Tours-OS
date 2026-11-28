# Go Away Tours & Travel: public site design and build guide

Read this before writing any public page or shared component. It is the single source for look, motion,
file ownership and the shared building blocks.

## 1. What the owner asked for (in his words, summarised)

- "The best tour site in the world": premium, clean, clearly designed by a person, never template-like or AI-looking.
- **Alive, not static.** Real video, well-made animation, things that move as you scroll. A plain static page is a failure.
- **Explorable.** Visitors should be able to explore (a map, routes, day-by-day journeys, filters), not just read a brochure.
- **No plain backgrounds.** Every section sits on photography, video, a drawn scene, texture or a toned surface.
- **Feels like an app on phone and iPad.** No overly long pages; use swipe rails, tabs, accordions and sticky actions.
- Beautiful pictures, well arranged. Reference sites (jaynevytours.com, kiliafricatours.com) have good photos but "basic" layouts: do much better than them and do not copy them.

## 2. Art direction: "a field journal at dusk"

The brand is deep teal with a white bird, and the tagline "Go where you feel most alive". The site reads like an
expedition journal kept by someone who loves this country: large confident photographs, a serif voice, small
handwritten notes in the margins, and the warm light of late afternoon.

**Rhythm.** Alternate two worlds so pages never feel flat:
- *Night* sections: `bg-night`/`bg-deep`, text `text-paper`/`text-sand`, used for heroes, video, immersive bands, the footer.
- *Paper* sections: `bg-paper`/`bg-sand`, text `text-ink`, used for reading (itineraries, guides, forms).
  Paper is never flat white: it carries the `paper-grain` utility or a faint contour-line motif.

**Colour tokens** (defined in `src/app/globals.css`, use the Tailwind names, never raw hex in components):
`night #031a1a` · `deep #062b2b` · `forest #0a3d3c` · `teal #01595a` (brand) · `lagoon #1f8a85` · `mist #a9cfc9` ·
`sand #f3eadb` · `paper #fbf7f0` · `sun #e8a23c` (the ONE accent: CTAs, eyebrows, active states) · `ember #d2622c` (rare) · `ink #0d1f1f`.
Do not add colours. No purple, no blue gradients, no neon, no glow, no gradient text.

**Type.**
- `font-display` (DM Serif Display): headlines only. Big and calm: hero `text-[clamp(2.6rem,7.5vw,6rem)] leading-[0.98]`, section `clamp(2rem,4.5vw,3.5rem)`.
- `font-sans` (Hanken Grotesk): everything else. Body 1rem to 1.125rem, generous line-height.
- `font-script` (Caveat): the journal handwriting. At most one short phrase per section (a margin note, a signature line). Colour `text-sun` on night, `text-teal` on paper.
- `.eyebrow` utility for small caps labels above headings.

**Shape.** Radius 14px on cards (`rounded-[14px]`), 10px on controls, full-bleed photography with square edges for
bands. Hairline borders (`hairline` utility). No drop-shadow stacks, no over-rounded pills everywhere, no emoji,
**no sparkle/star-burst icons** (lucide `Sparkles`, `Sparkle`, `WandSparkles`, `Stars` are banned). Icons are lucide, thin, used only when they mean something.

**Layout.** Max content width `max-w-7xl`, side padding via `px-safe` (+ `lg:px-10`). Asymmetric editorial grids
(7/5, 8/4, offset images, overlapping captions) rather than three identical centred cards. Each page should have at
least one layout moment that a template would not have (an overlapping image pair, a pinned side label, a full-bleed
photo with a small caption card, a numbered route list beside a tall image…).

## 3. Motion

Motion is required, but it must be smooth, purposeful and cheap. Only `transform`, `opacity`, `clip-path`.
Everything respects `prefers-reduced-motion` (content must be fully visible with motion off) and nothing depends on
JS to become visible for no-JS/slow devices (reveals start visible until the script marks the page as ready).

Use the shared kit in `src/components/motion/` (built in stage 1):
- `<Reveal as? delay? y?>` fade-and-rise when scrolled into view. Stagger siblings with `delay`.
- `<RevealImage>` image wipes open with a clip-path mask and settles from 1.08 scale.
- `<KenBurns>` slow endless zoom/pan on a hero photo.
- `<Parallax speed>` gentle vertical drift on scroll for a decorative layer.
- `<Marquee>` slow endless horizontal band (destination names, route names).
- `<Rail>` horizontal scroll-snap carousel with prev/next buttons on desktop and free swipe on touch. Use for cards on phones instead of tall stacks.
- `<VideoReel clips>` crossfading silent video loops, poster first, plays only in view, pauses on reduced motion or data saver.
- Hover: photos scale to 1.04 over 700ms, captions slide 4px, arrows nudge. Buttons do not bounce.

## 4. Phone and iPad rules (taken from ZELab)

- `viewport-fit=cover` is on. Use `px-safe`, `pt-safe`, `pb-safe`, `pb-tabbar`. Use `dvh`, never `vh`, for full-height blocks.
- A fixed bottom tab bar is shown below `md` (Home, Safaris, Destinations, Plan, Menu). Page content gets `pb-tabbar` from the site layout.
- Inputs are 16px on touch devices (already global). Touch targets at least 44px.
- No horizontal page scroll at 360px. Card collections become `<Rail>` on phones.
- Keep pages short on phones: collapse long content into tabs/accordions (`<details>`), and show 3 to 6 items then "View all".
- Detail pages have a sticky bottom action bar on phones ("Request a quote") above the tab bar.
- Check at 360/390 (phone), 768/820 (iPad portrait), 1024 (iPad landscape), 1280+, 1536+.

## 5. Honesty rules (business rules, not negotiable)

- No fake prices, reviews, ratings, awards, statistics ("500+ happy travellers"), guarantees or team members. Never.
- A package with no `startingPrice` shows "Request a quote" where the price would be.
- Testimonials, FAQs, team members, guides come only from the database. When there are none, the section is **left out**
  (home) or shows a designed empty state with a useful action (dedicated page). Never invent filler.
- "Why choose us" may only state neutral, verifiable facts about how the company works (based in Moshi at the foot of
  Kilimanjaro, trips are planned to order, you talk to the people who run your trip). No superlatives, no "best", no numbers.
- Contact details come from `getSettings()`. A missing phone/WhatsApp/email hides that control. Nothing is hardcoded.
- All catalog content (packages, destinations, itineraries) comes from the database through `src/lib/catalog.ts`.
- Every button and link does something real. No dead buttons, no "coming soon".
- Photo alt text describes what is visible (`PHOTOS[name].alt`), it does not claim a place.

## 6. Routes (public, all under `src/app/[locale]/(site)/`)

| Page | Path | Owner (stage 2) |
| --- | --- | --- |
| Home | `/` | home |
| About Us | `/about` | about |
| Our Team | `/team` | about |
| Tanzania Safaris | `/safaris` | services |
| Kilimanjaro Climbing | `/kilimanjaro` | services |
| Zanzibar Holidays | `/zanzibar` | services |
| Day Trips & Excursions | `/day-trips` | services |
| Safari Packages (all tours, filters) | `/tours` | tours |
| Tour Package Details | `/tours/[slug]` | tours |
| Destinations | `/destinations` | destinations |
| Destination Details | `/destinations/[slug]` | destinations |
| Travel Guide | `/travel-guide`, `/travel-guide/[slug]` | editorial |
| FAQ | `/faq` | editorial |
| Testimonials & Reviews | `/testimonials` | editorial |
| Contact Us | `/contact` | enquiries |
| Custom Trip Planner | `/plan-your-trip` | enquiries |
| Booking & Quotation Request | `/request-quote` (accepts `?tour=<slug>`) | enquiries |

Customer Account (`/account`) is Phase 4: do not build it and do not link to it yet.
Use `Link` from `@/i18n/navigation` for every internal link (it keeps the language prefix). Never `next/link` on the public site.

## 7. Languages

Locales: `en` (default, no prefix), `fr`, `de`, `es`. Interface text lives in `messages/<locale>/<namespace>.json`
(one file per namespace, list in `messages/index.ts`). **Each owner edits only its own namespace files and must fill
all four languages with the same keys**, written naturally by a fluent speaker (not word-for-word).
Database content (package text etc.) is shown in English until a reviewed translation exists; do not machine-translate it.
Server components: `getTranslations('namespace')`. Call `setRequestLocale(locale)` at the top of every page and layout.
`params` and `searchParams` are Promises in Next 16: `const { locale } = await params`.

## 8. Shared building blocks (stage 1 creates these; stage 2 only imports them)

Data (`src/lib/`)
- `catalog.ts`: every read of packages, categories, destinations, testimonials, FAQs, guides, team. Public reads only return `PUBLISHED`/published rows. Paginated lists. Exposes the card types.
- `format.ts`: `formatPrice`, `formatDuration`, date helpers (locale aware).
- `seo.ts`: `buildMetadata()` (title, description, canonical, hreflang alternates, Open Graph, Twitter card) and JSON-LD builders (Organization, BreadcrumbList, TouristTrip, FAQPage, Article). `<JsonLd data />` in `src/components/seo/JsonLd.tsx`.
- `media.ts`: `PHOTOS`, `VIDEOS` (already written). `settings.ts`: `getSettings()`, `whatsappLink()`.

Components
- `src/components/motion/*`: the motion kit above.
- `src/components/media/*`: `Photo` (next/image wrapper taking a `PHOTOS` name or a URL + alt), `VideoReel`, `PageHero` (the standard inner-page hero: photo or video, overlay, eyebrow, title, intro, breadcrumbs, optional actions).
- `src/components/site/*`: `Header`, `TabBar`, `Footer`, `LocaleSwitcher`, `WhatsAppButton`, `Breadcrumbs`, `Section`, `SectionHeading`, `ButtonLink`, `QuoteBand` (the reusable "plan your trip" call to action band).
- `src/components/catalog/*`: `PackageCard`, `DestinationCard`, `PriceTag`, `TanzaniaMap` (interactive SVG map of Tanzania with destination pins from the database).

Stage 2 owners may add their own components under `src/components/<owner>/` and their own route folders. They must
**not edit** shared files (anything listed above, `globals.css`, `messages/index.ts`, `prisma/schema.prisma`,
`package.json`, other owners' folders). If a shared piece is missing something, build a local wrapper and report it
in your final summary instead of editing the shared file.

## 9. Engineering rules

- Server Components by default; add `'use client'` only for real interactivity, and keep client components small.
- Images: always through `Photo`/`next/image` with correct `sizes`; only the hero image is `priority`.
- Video: `preload="none"`, `muted`, `playsInline`, `loop`, poster always, never autoplay with sound.
- Queries: select only needed fields, paginate lists (12 per page), no N+1.
- Forms: server actions with zod validation, rate limiting (`src/lib/rate-limit.ts`), a hidden honeypot field, and
  `useFormAction` from `src/components/ui/form.tsx` so fields survive a validation error. Never trust client input.
- Accessibility: one `h1` per page, logical heading order, labelled controls, visible focus, colour contrast AA on
  both night and paper, `alt` on every image, keyboard-usable carousels/accordions/map.
- TypeScript strict, no `any`. Run `npx tsc --noEmit` and `npx eslint <your files>` before finishing.
- Do **not** start a dev server, run `next build`, run migrations, commit, or push. A dev server is already running on port 3000 for the lead to check pages.
