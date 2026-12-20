# SolarCare

Web-based solar panel cleaning and maintenance service for Gujranwala, Pakistan.

- **Headline:** Clean Panels. Full Power.
- **Tagline:** Don't let dust reduce the value of your solar investment. Keep your panels clean with SolarCare!
- **Contact:** 0334-1403786 (phone / WhatsApp) · solarcare@gmail.com · SolarCare.com · GIFT University, Gujranwala, Punjab, Pakistan

Bilingual (English / اردو with RTL), mobile-first, photo-first hero with an optional 3D view, a 3-screen booking flow, a customer account and a password-protected admin dashboard.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router) + React 19 + TypeScript |
| Styling | Tailwind CSS 3, Inter + Noto Nastaliq Urdu / Noto Sans Arabic via `@fontsource` |
| 3D / animation | Three.js (lazy-loaded) + CSS fallbacks, Framer Motion |
| Backend | Next.js route handlers, session cookies (bcrypt password hashes) |
| Storage | SQLite (`better-sqlite3`) in `DATA_DIR`, photos stored as BLOBs in the database |

The brief allowed "clearly structured persistent storage" when Supabase/Firebase is not possible. That is what this build uses: **a real backend and a real SQLite database**, with role-based access (`customer`, `admin`), bookings, photo storage and server-side validation. No external account is needed to run it. To move to Supabase/Firebase later, replace `lib/db.ts` and the query helpers in `lib/services.ts`; the API routes can stay as they are.

## Run locally

Needs Node.js 20 or newer.

```bash
npm install
cp .env.example .env      # optional, defaults work for local use
npm run dev               # http://localhost:3000
```

Production build:

```bash
npm run build
npm start                 # http://localhost:3000
```

Other scripts: `npm run typecheck`, `npm run lint`.

## Environment variables

| Name | Default | Purpose |
| --- | --- | --- |
| `DATA_DIR` | `./data` | Folder for `solarcare.db`. Use a persistent disk in production. |
| `ADMIN_EMAIL` | `admin@solarcare.pk` | Admin account created on first run. |
| `ADMIN_PASSWORD` | `SolarCare@2026!` | Change before going live. |
| `ADMIN_NAME` | `SolarCare Admin` | Display name of the admin account. |
| `COOKIE_SECURE` | `false` | Set to `true` behind HTTPS. |
| `SEED_DEMO` | `true` | Set to `false` to start with only the admin user (no demo customer or sample jobs). |
| `SHOW_DEMO_CREDENTIALS` | `true` | Set to `false` to hide demo login hints on the login screens. |
| `NEXT_PUBLIC_SITE_URL` | `https://solarcare.com` | Canonical URL used in metadata. |

### Accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `ADMIN_EMAIL` (default `admin@solarcare.pk`) | `ADMIN_PASSWORD` (default `SolarCare@2026!`) |
| Demo customer (evaluation only) | `demo@solarcare.pk` | `Demo@1234` |

The demo customer and its sample records are labelled "Demo record" in the UI and are only created in a blank database. Set `SEED_DEMO=false` for a clean launch.

## Navigation

- **Desktop (1280px and wider):** sticky white header. Logo left; Home, Why SolarCare, Services, Packages, How It Works, Safety, Contact in the centre; EN / اردو toggle, Account and a green Book Now button on the right. Secondary pages live under More (used below 1280px).
- **Mobile and tablet (below 1280px):** compact header with logo, language toggle and menu button, a slide-out drawer, and a fixed bottom bar: Home | Packages | Book (centre, highlighted) | Account | More. A floating WhatsApp button sits above the bar.

## Pages

| Route | Content |
| --- | --- |
| `/` | Photo-first hero (optional Watch in 3D button), three trust points, Why SolarCare (dust causes + NREL US figure), services and packages, six-step How it works, safety and quality, who we serve, free demo band, FAQ preview, contact call to action |
| `/why-dust` | Dust problem, Gujranwala dust sources, rain myth, sourced NREL figure, honest promise, before/after images |
| `/how-it-works` | Six steps with a scroll-driven 3D scene |
| `/packages` | Five pricing cards (Quarterly highlighted as most popular), what is included / not included, price table, pooled property averages, quote helper |
| `/book` | Three screens: package → details (with live availability) → confirm, with simulated SMS/WhatsApp message |
| `/account` | Saved addresses, upcoming and past bookings, reschedule / cancel, completion report with photos, review form, renewal and next-clean recommendation |
| `/reviews` | Verified reviews only; empty state until a real completed booking leaves one |
| `/safety` | Method, two-person crew, hazard and control table, quality assurance |
| `/who-we-serve` | Six buyer segments, commercial / institutional contract form (SLA, invoices, named contact) |
| `/innovation` | Route optimisation, soiling-based scheduling, photo-verified completion, WhatsApp assistant chat widget |
| `/demo` | Free demo form and referral explanation |
| `/faq` | Rain, safety, insurance, water, frequency, payments, what we do not promise |
| `/sustainability` | Water efficiency, generation recovery, asset life, local jobs, awareness campaign |
| `/coming-soon` | Wazirabad, Gujrat and Sialkot waitlist |
| `/contact` | Exact contact details, Google Maps link to GIFT University, message form |
| `/login`, `/register` | Customer authentication |
| `/admin` | Password-protected dashboard (admin role): job queue, crews, route grouping, photo upload, reminders, customers, enquiries, stats, CSV export |

## What is simulated

- **SMS and WhatsApp messages** are not sent. They are written to the `messages` table and shown on screen and in the admin "Reminders" and "Messages" lists.
- **Payments** are not charged. Cash on completion, bank transfer and mobile wallet are recorded on the booking only.
- **Reviews** exist only for completed bookings. The site shows an empty state until a real review is left.
- **Prices** are planning estimates. Each is labelled "Estimated". The single sourced statistic is the NREL soiling figure, labelled "Sourced" and "US data". The dust slider gauge is labelled illustrative and shows no percentages.
- **Photos** in `public/images` are labelled "Illustrative image". `crew-cleaning.jpg`, `hero-solar.jpg` and `og-cover.jpg` are local Pexels stock photos (see `brochure/PHOTO_SOURCES.md`). `hero-crew.jpg` is cropped from the supplied desktop-home design reference. `panel-before.jpg` is a visual edit of the clean photo. Replace them with real SolarCare photos before launch.

## Images

`public/images` holds optimised local JPEGs (hero photo, hero crew photo, crew, before/after, social card). Rebuild them from `brochure/assets/photos` and the supplied reference image with:

```bash
python scripts/build-images.py   # needs Pillow
```

## Deploy

The app uses `output: 'standalone'` in `next.config.ts`.

1. Build: `npm run build`.
2. Start: `node .next/standalone/server.js` (copy `.next/static` and `public` beside it, or run `npm start` on the full project).
3. Set a persistent disk for `DATA_DIR` and back up `solarcare.db`.
4. Set `COOKIE_SECURE=true` behind HTTPS, and set a strong `ADMIN_PASSWORD`.
5. Set `SEED_DEMO=false` and `SHOW_DEMO_CREDENTIALS=false` for a live launch.

Any Node host works (a VPS, Railway, Render, Fly.io). A serverless host with an ephemeral filesystem will lose the SQLite file unless `DATA_DIR` is on a persistent volume.

## Project structure

```
app/                 Pages, layout, API route handlers
components/          UI: site chrome, home scenes, booking, account, admin, tutorial, providers
lib/
  constants.ts       Brand, contact, packages, areas, slots
  pricing.ts         Estimate helpers
  services.ts        Booking, routing, reminders, account and admin logic
  db.ts              SQLite schema, seed and helpers
  schemas.ts         Zod validation
  dates.ts           Pakistan-time helpers and next-clean recommendation
  i18n/en.ts, ur.ts  Full English and Urdu dictionaries
  device.ts          WebGL / reduced-motion / Lite-mode detection
public/images/       Optimised local images
brochure/            Source SolarCare tri-fold brochure (PDF + assets)
scripts/             build-images.py, smoke.mjs, e2e.mjs, i18n-diff.mjs
data/                SQLite database (gitignored, created on first run)
```

## Checks that were run

- `npx tsc --noEmit` passes.
- `npm run build` passes.
- `node scripts/smoke.mjs` returns 200 for every page (and 307 → login for `/account`, 404 for unknown routes).
- `node scripts/e2e.mjs` passes: register, availability, book, double-booking rejected (409), admin login, confirm, route proposal and confirm, completion rejected without photos, upload before/after, complete (schedules next visit), photos served only to the owner, review created once, CSV export.
- `node scripts/i18n-diff.mjs` reports 1110 English keys and 1110 Urdu keys, with no missing or extra keys.
- Urdu pages render with `<html lang="ur" dir="rtl">`.
