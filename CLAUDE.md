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

## Rules
- Every server action re-checks permission with `requireStaff(...)`; UI hiding is never the only guard.
- A submitted form is only an inquiry (`NEW_INQUIRY`); staff move statuses by hand. Never auto-confirm.
- No fake prices, reviews, ratings or claims. No price means "Request a Quote". Testimonials only from admin.
- No currency conversion with fixed rates. Tour content is not machine-translated without review (`Translation.isReviewed`).
- No plain backgrounds; no sparkle icons; photos are free-licensed stock or the client's own (never copied from other tour sites).
- Do not push or deploy unless Nino says so. Commit locally.

## Commands
`npm run dev` · `npm run typecheck` · `npm run lint` · `npm run db:migrate` · `npm run db:seed` (first Super Admin + company contacts, safe to re-run)

## Build phases
1. Foundation (done): schema, design system, staff auth and roles, Settings, Staff accounts.
2. Public site (18 pages, SEO). 3. Booking engine and emails. 4. Customer accounts. 5. Full admin dashboard and testing.
