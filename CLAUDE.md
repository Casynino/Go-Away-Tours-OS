# Go Away Tours & Travel

Tourism website and business management platform for a Tanzania tour operator (Moshi, Kilimanjaro).
Brand: deep teal `#01595A`, white bird/Africa logo, tagline "Go where you feel most alive".

## Stack
Next.js 16 (App Router, `src/`), TypeScript, Tailwind 4, Prisma 6 on Postgres, next-intl (en default, fr, de, es),
own auth (jose JWT cookie + bcryptjs), zod validation, lucide icons. Local dev uses local Postgres (`goaway_dev`).

## Layout
- `src/app/[locale]/…` public site (localized). `src/app/admin/…` staff area (English, not localized). `src/proxy.ts` handles language routing only.
- `src/lib/auth.ts` sessions and `requireStaff(permission)`. `src/lib/permissions.ts` is the single role/permission list.
- `src/lib/settings.ts` company details, socials, currencies, languages (table `WebsiteSetting`). Never hardcode contact details.
- `src/components/ui/form.tsx` shared form pieces; use `useFormAction` so fields are not cleared on a validation error.
- `src/components/brand/Scene.tsx` drawn dusk backdrop used behind staff and sign-in screens.
- Design tokens and phone/safe-area rules are in `src/app/globals.css`.
- Staff overview: rows from `src/lib/dashboard.ts` (role scoped), counting in `src/lib/dashboard-figures.ts` (tested).
  Lists use `components/admin/DataTable.tsx`. The sidebar starts folded (owner's choice).
- "How we work" pages (`/how-we-work/<topic>`): topics in `components/how/topics.ts`, text in `messages/*/how.json`.
- The "by Nino" credit (`components/site/Credit.tsx`) links to https://www.casynino.com (new tab), the owner's own
  portfolio, a separate project. The address is kept once, in `src/lib/maker.ts`. The old `/nino` portfolio page is
  gone: `next.config.ts` redirects it there permanently.
- `/how-to-use` (in the menu and footer): the 46-second film `public/media/video/how-to-use.*` and the steps in words
  (`messages/*/how.json` under `use`).
- Both log-in pages offer a 30-second film (`components/site/HowToVideo.tsx`, `public/media/video/how-to-log-in*`).
  Its sources and the client guide are in `guide/`, `video/`, `marketing/` (gitignored, this computer only).

## Rules
- Every server action re-checks permission with `requireStaff(...)`; UI hiding is never the only guard.
- A submitted form is only an inquiry (`NEW_INQUIRY`); staff move statuses by hand. Never auto-confirm.
- No fake prices, reviews, ratings or claims. No price means "Request a Quote". Testimonials only from admin.
- No currency conversion with fixed rates. Tour content is not machine-translated without review (`Translation.isReviewed`).
- No plain backgrounds; no sparkle icons; photos are free-licensed stock or the client's own (never copied from other tour sites).
- Do not push or deploy unless Nino says so. Commit locally.

## Staff and customer rules (server enforced; keep the tests passing)
- `src/lib/requests.ts` scopes every request: managers see all, Booking Staff only their own, Content Managers none.
- Money (`src/lib/money.ts`): only `payments.record` (Manager, Super Admin) records it; no currency conversion;
  payment rows are never edited or deleted, only voided with a reason; "Deposit paid"/"Fully paid" need recorded money.
- Confirming needs a published, bookable trip and the staff tick that the customer agreed; departure seats are taken
  and released with the status.
- Staff can add a booking by hand (Bookings > Add booking): phone or email required, starts unconfirmed; Booking
  Staff keep the ones they add.
- Website content is edited through `src/lib/content/` (fields in `entities.ts`, rules in `engine.ts`). A trip is
  published only with days 1..N in its plan. Trips and destinations are archived, not deleted.
- Customers see only records linked to their account; earlier requests link only after a password-reset email proves the address.
- Translations (`src/lib/translate.ts`) show only when ticked as checked.
- Contacts (given 29 Nov 2026, editable in Settings): WhatsApp 0626 530 037, info@goawaytours.com, booking@goawaytours.com.

## Commands
`npm run dev` · `npm run typecheck` · `npm run lint` · `npm test` (local database only) · `npm run db:migrate` · `npm run db:seed` (first Super Admin + company contacts, safe to re-run)

## Build phases
All five phases are built (foundation, public site, booking and payments, customer accounts, admin dashboard).
Vercel runs `scripts/prepare-database.mjs` before each production build (`vercel-build`): migrations, and on the first
run the admin, starter content and practice records. Terminal alternative: `bash scripts/go-live.sh` (the owner types the database address and admin password; it migrates, adds
the first admin, starter content into an empty database only). Hosting region `fra1` next to the Neon database.
Practice records (asked for by the owner, 29 Nov 2026): `bash scripts/sample-data.sh add|remove`, all marked "(Demo)",
never public; remove them before real customers arrive.
The GitHub repository `Casynino/Go-Away-Tours-OS` is **public**: never commit secrets or personal details.
Live since 29 Nov 2026 at https://go-away-tours.vercel.app (Vercel project `go-away-tours`; every push to `main`
deploys, so push only when Nino says so). Still open: email service, photo storage, own domain, real prices.
Email needs `RESEND_API_KEY` and `EMAIL_FROM`; photo uploads need `BLOB_READ_WRITE_TOKEN`.
