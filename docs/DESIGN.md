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
- (Superseded by REVISION 2: the public site has NO bottom tab bar; it uses a burger menu.)
- Inputs are 16px on touch devices (already global). Touch targets at least 44px.
- No horizontal page scroll at 360px. Card collections become `<Rail>` on phones.
- Keep pages short on phones: collapse long content into tabs/accordions (`<details>`), and show 3 to 6 items then "View all".
- Detail pages have a sticky bottom action bar on phones ("Request a quote").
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

---

# REVISION 2 (owner feedback, 28 Nov 2026). This section overrides anything above that conflicts with it.

The owner reviewed the first build. He likes the videos. He is **not yet satisfied** with the overall design and asked for
much more. His points, and what they mean for the build:

1. **"We still don't have a good background that is moving", like Ecosphere and Target Express.**
   In his other sites one living picture sits behind the whole site and moves (Ecosphere: a drawn landscape that rises
   into place and sinks at different speeds as you scroll; Target Express: an ambient sky that drifts behind every
   section). Our flat night/paper bands with a faint contour pattern do not count. → **One living landscape behind the
   entire public site** (`LivingBackdrop`), with the content laid over it. See "Living backdrop" below.
2. **The phone version must be very clean and nice**, like the app designs he sent (bright travel apps: ivory/white
   surfaces, large rounded photo cards, quick category chips, clear type, generous spacing,
   itinerary timelines and maps as first-class screens). The current phone view is dark, heavy and long. → "Phone = app" below.
3. **Well arranged, well designed, on phone, PC, iPad, everywhere**: nicer pictures, video, animation, well-set text.
4. **The sign-in page must be as good as Target Express and JADEL**: those are a looping film of a small low-poly world
   that tells the company's story. → A rendered Go Away world film (separate task).

## The look now: "daylight journal"

Keep the brand (teal `#01595a`, the one warm accent `sun`, serif display, script notes) but turn the lights on.
The closest references he sent are the ivory, serif, map-and-itinerary journal apps (calm, editorial, warm) and the
bright card-based booking apps (clear, friendly, obviously tappable). Blend them:

- **Base is light.** `paper`/`sand` ivory surfaces carry almost all content. Night (`night`/`deep`) is now the accent:
  the hero overlay, one immersive band per page at most, and the footer.
- **Cards are soft and tactile.** Radius `rounded-[22px]` (phones `rounded-[20px]`), a hairline `border-ink/8`, and one
  soft layered shadow (add a `shadow-card` utility: e.g. `0 1px 2px rgb(13 31 31 / .06), 0 12px 32px -12px rgb(13 31 31 / .18)`).
  Photo cards have the photo edge to edge at the top (or full-bleed with text on a gradient), a small pill label on the
  photo, a clear title, one line of facts, and one obvious action.
- **Pills and chips.** Filters, categories, tabs and small labels are rounded-full chips (active chip = `bg-teal text-paper`
  or `bg-sun text-night`). Use them for quick navigation rows under heroes.
- **Buttons.** Primary `bg-sun text-night` (unchanged) or `bg-teal text-paper` on light surfaces; rounded-full on phones
  and in hero areas; full-width inside phone sheets.
- **Type on light.** Headlines `text-ink` in the display serif; body `text-ink/75`; eyebrows `text-teal`. Still no
  gradient text, no glows, no emoji, no sparkle icons, no purple.
- New radius and shadow tokens are added to `globals.css` by the shell owner; everyone else uses them.

## Living backdrop (site-wide, the signature)

`src/components/site/LivingBackdrop.tsx`, mounted once in the public site layout, `position: fixed; inset: 0; z-index: -1`.
A drawn, layered Tanzanian landscape in SVG (no photo, no video, a few kilobytes), in **daylight**:
- From the back: sky, sun, drifting clouds, Kilimanjaro with its snow cap, three or four ranges of hills, a ribbon of
  river or lake, acacia trees, grass, and life: birds crossing, a hot air balloon drifting, a far line of animals walking,
  a safari vehicle crossing a ridge now and then.
- **It moves on its own** (clouds, birds, balloon, animals, heat shimmer, tree sway: slow, seamless loops) **and it moves
  with the page**: each range is its own layer and sinks/shifts at a different speed as you scroll (parallax), driven by
  one small client script that writes a `--scroll` CSS variable (rAF-throttled, passive listener).
- **The day passes as you scroll**: top of the page is early morning light, the middle is bright day, the bottom (above
  the footer) is golden hour and the footer itself is dusk. Drive sky, sun position and tint from the same variable.
- Fully still under `prefers-reduced-motion`; never blocks interaction; never causes layout shift; cheap on phones
  (transform/opacity only, `will-change` used sparingly, animation paused when the tab is hidden).

Content sits over it in two ways, and pages must use both so the backdrop is actually seen:
- **Sheets**: the default section surface. An ivory panel with large top radius (`rounded-t-[28px]`, on desktop inset
  from the viewport edges with a max width and rounded all round), soft shadow, slightly translucent
  (`bg-paper/95` + backdrop blur) so the landscape glows at its edges.
- **Windows**: gaps between sheets (about 38–55dvh on desktop, 28–40dvh on phones) where the living landscape shows
  through, carrying only a short floating line (a serif pull line, a script note, or a marquee). Every page has at
  least one window. The home page has two or three.
`Section` gets tones for this: `sheet` (default), `sheet-sand`, `window`, plus the existing `night` for the one immersive
band and the footer. The old `paper`/`sand`/`deep` tones map onto the new ones so nothing breaks.
Heroes: the home hero keeps its full-screen video (he likes it) but **lighten the overlay** so the footage is clearly
visible: darken only where text sits (a bottom/left gradient), never a flat dark wash. Inner-page heroes are a large
photo or video inside a rounded frame with margins (like a big app card) sitting on the living backdrop, so the
landscape is visible around it; title and facts sit on the photo's lower gradient or on a sheet that overlaps it.

## Phone = app

Below `md` the site should feel like a well-made travel app:
- **No bottom tab bar on the public site.** The owner was explicit (28 Nov 2026): the bottom icon bar is for the staff
  dashboard only. Remove `TabBar` from the public layout, and remove the `pb-tabbar` padding that made room for it.
- **Burger menu, like JADEL.** Top bar: logo left; on the right the language switcher and a burger button (lucide `Menu`,
  44px target). It opens a **full-screen menu** modelled on JADEL's (`JADELFootball/src/components/SiteHeader.tsx`, read
  it): a sticky top row with the logo and a close button; then grouped sections with a small label each ("Trips",
  "Explore", "Company"); every item is a big row with a small rounded photo thumbnail, the page name, one line of
  description and a chevron; a primary "Plan your trip" button; then contact actions (call, WhatsApp, email, only those
  set in settings) and the language switcher. Night surface, slides/fades in, body scroll locked, focus trapped, Escape and
  route change close it. The same burger is used up to the desktop breakpoint where the full navigation fits.
- **Desktop navigation, like JADEL's mega menu**: hovering or clicking "Safaris & trips" / "Destinations" opens a wide
  panel with photo rows (thumbnail + name + one line) and one large feature card with a photo; other links are plain.
- **Compact top bar** that is transparent over the hero and becomes a slim solid bar on scroll.
- Detail pages still have their own fixed bottom **action bar** on phones (price on the left, main button on the right):
  that is an action, not navigation, and it stays. It now sits at the very bottom (safe-area aware) since there is no tab bar.
- **Under the hero: quick category chips** in one swipeable row (Safaris, Kilimanjaro, Zanzibar, Day trips, Culture, Plan a trip).
- **Everything is a card in a rail or a tidy single column.** Section header row = title left, "See all" right. No
  two-line eyebrow + giant headline + paragraph stacks before every rail: one clear title, optional one-line note.
- **Short pages.** Home on a phone should be around 5–6 screens, not 10: hero, chips, featured rail, map (compact, with
  the detail card as a bottom sheet), destinations rail, a 3-point "how we work" strip, call to action. Secondary content
  collapses or moves behind "See all".
- **Detail screens** follow the app pattern: big rounded photo, title and facts, chips for the sections, a clean
  itinerary timeline (dot-and-line, day label, title, one line, chevron to expand), a location map card, a fixed bottom
  action bar with the price/"Price on request" on the left and the main button on the right.
- Tap targets ≥ 44px, body text 16px, comfortable line length, nothing cramped at 360px.

## iPad and desktop

Not a stretched phone. iPad portrait (768–834): two-column cards, burger menu still used; iPad landscape
(1024) and laptop: editorial grids with real asymmetry. Wide screens (1536+): content max width holds, the living
backdrop fills the sides. Check 390, 820, 1024, 1440.

## Looking at your work

`scripts/shot.sh <path> <out.png> [width] [height] [scrollY]` takes a real screenshot with headless Chrome (the dev
server is running on port 3000). Examples: `scripts/shot.sh / /tmp/x/home-phone.png 390 844`, then
`scripts/shot.sh / /tmp/x/home-phone-2.png 390 844 1700` for further down. Read the PNG to see it. **You must look at
your pages at 390x844, 820x1180 and 1440x900 (top and scrolled) and fix what looks wrong before you finish.** With a
scroll offset, fixed bars are drawn where they sit on the tall capture, so judge them on the unscrolled shot.
Scroll-reveal content below the fold may be captured in its hidden "pending" state: that is a capture artifact, not a bug.

## Owner note, 28 Nov 2026 (late): no big icons, no bulky shapes

Looking at the phone home screen the owner said the big icons along the bottom are "not my view" and are "big for no
reason". He wants clean, quiet, well-proportioned shapes and a clean page "like other good sites". So, everywhere on the
public site:
- No bottom icon bar (already stated above). Navigation is the burger menu.
- **Icons are small and rare**: 16–20px, thin stroke, only where they carry meaning (an arrow on a link, a clock next to
  a duration, a pin next to a place). Never an icon inside a big coloured tile or circle as decoration, never a row of
  large icon buttons, never icons used to fill space.
- **Shapes are calm**: no oversized pills, no chunky filled blocks, no heavy outlines. Chips are slim (32–36px tall,
  44px tap area via padding), buttons are one consistent height, cards are plain and well-proportioned.
- Let photographs, typography and spacing do the work. When in doubt, remove the ornament.

## Owner note, 28 Nov 2026 (late): NO scrolling text band (marquee)

The owner pointed at the teal band of destination names sliding across the home page and said: "no need of this, and
don't put this on any of my sites next time". So:
- **Remove the marquee band from the home page** and do not use `<Marquee>` (or any endlessly scrolling strip of words,
  names or logos) anywhere on the site, including inside "windows" over the living backdrop.
- A window carries one short, still line (a serif pull line or a script note), nothing that scrolls sideways.
- Where the marquee was, simply let the sections follow each other with good spacing.

## Owner note, 29 Nov 2026: the DRAWN landscape backdrop is rejected. The backdrop is now REAL PHOTOGRAPHY.

The owner saw the drawn SVG landscape behind the site and said it is "bad" and "not realistic". Beside real photos and
video it read as a cartoon. It has been removed. This note overrides the "Living backdrop" section above:
- `LivingBackdrop` now shows **real photographs** (from `PHOTOS`), fixed behind the page, drifting slowly, and changing
  as the page is scrolled. Nothing drawn, no illustrated animals, clouds, balloons or vehicles anywhere on the public site.
- Everything else about the layout stays: ivory **sheets** carry the content and **windows** are the gaps where the
  photograph behind shows through, with one short still line on a small paper label.
- The site must read as a **clean, realistic, well-designed travel site**: real photography and real video, calm ivory
  surfaces, excellent type and spacing. No illustration, no ornament, no cartoon elements. If something drawn is still
  on a public page (other than the map of Tanzania and the Kilimanjaro altitude chart, which are information), remove it.
- Do not report the missing drawn landscape as a problem, and do not rebuild it.

## REVISION 3 (29 Nov 2026). This is the direction now; it overrides the sheets, windows and photo backdrops above.

The owner rejected the ivory sheets ("big shapes", "they destroy the background") and the photo backdrop, and pointed at
his own two sites as the standard. What those two have in common:
- **A live world behind the whole site, drawn in real time by one WebGL fragment shader** and tied to scrolling (one is
  a flight above the cloud; the other a ray-traced stadium where scrolling dribbles the ball). Not pictures, not a drawing.
- **Content sits straight on that world in small, simple shapes**: a narrow column (about 64rem), modest headings
  (about 1.75–2.15rem, two-tone), compact photo cards, thin glass panels. The world stays in view between and around them.

Ours: `src/components/site/WorldScene.tsx`: a game drive across the plains at golden hour toward Kilimanjaro. Scrolling
drives forward along the track; going down the page the evening passes to a starry teal night; a balloon rises; behind
content the picture dims so words read. Without WebGL the gradient on `.world` shows.

Rules for every public page from now on:
- Use the `column` utility for the page column, the `glass` utility for panels and info cards, `on-world` on light text
  that sits straight on the picture. Headings are `text-paper` with the second half in `text-sun`.
- Photo cards: 14px radius, photo with a bottom gradient, title in the display serif at about 1.25rem, one quiet line.
- No ivory sheets, no full-width panels, no oversized cards or headings, no marquee, no bottom tab bar, no big icons.
- The home page (`src/app/[locale]/(site)/page.tsx`) is the reference implementation. Inner pages still use the old
  `Section` sheets and must be converted to match it.

## Owner decisions after Revision 3 (these override older notes above)

- Public actions are gold underlined words (`.cta`), never boxed buttons. Planning links carry the nudging double
  arrow (`NudgeArrow`, from the ZELab wallet).
- Desktop menu panels are small: 8.75rem x 4rem picture tiles with the name only, no description lines.
- Staff sign-in, laid out like JADEL's: logo top left, "Back to the website" top right, and only "Log in" with the
  nudging double arrow at the bottom centre (no welcome line, no pill); the form opens at the foot. The middle of the
  film stays clear.

## Staff app and screens (29 Nov 2026)

- The staff area follows the owner's ZELab panel (`components/admin/shell/AdminShell.tsx`): floating sidebar that
  folds to icons (folded by default under 1200px), grouped pages with search; on phones a top bar with Back, a bottom
  tab bar and a menu drawer. Sans headings, `StatCard` / `Box` cards (`components/admin/cards.tsx`).
- Phone first. Check 360, 412 (Huawei/Android), 768, 1024/1180 and 1440 wide: no sideways scrolling, no cut names,
  taps at least 32px high.
- Back must always work: menus and panels close on the phone's Back (`components/nav/history.ts`), sign-in and
  "just created" pages are replaced in history, and every inner page has a Back button on phones.
