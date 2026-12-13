# TLC 2026 — Registration site

The public site where people register for **Touching Lives at Christmas (TLC) 2026**. It replaces the old form at `forms.tkpmission.org/program/touching-lives-at-christmas/register`, collects the same information, and adds a guided multi-step flow, live validation and **one registration per email address**.

- Framework: Next.js 16 (App Router), React 19, Tailwind CSS 4
- Data: **SQLite** via Drizzle ORM and `@libsql/client`: a local file in development, [Turso](https://turso.tech) (hosted SQLite, free plan) in production. **One database is shared** with the orientation app.
- Validation: Zod 4 (the same schemas run in the browser and on the server)
- Forms: React Hook Form
- Runs on port **3000** in development

This repository is **`tlc_user`**. It shares one database with two other repositories:
- the orientation attendance site, [`tlc_orientation`](https://github.com/Deyems/tlc_orientation), which owns the `participants` table;
- the admin dashboard, [`tlc_admin`](https://github.com/Deyems/tlc_admin), which reads both.

What each app does, the user flows and a test checklist are in [PRODUCT.md](PRODUCT.md). Privacy, consent and data retention under Nigeria's Data Protection Act 2023 are in [DATA-PROTECTION.md](DATA-PROTECTION.md).

---

## What has been built

### Pages

| Route | What it does |
|---|---|
| `/` | Landing page: hero, closing date, the three TLC packages (Macro / Midi / Mini), "How registration works", call to action. Fully static. |
| `/register` | The registration form. The page shell is static; whether registration is still open is checked **per request**, inside a `<Suspense>` boundary. After the deadline it shows a "Registration has closed" panel instead of the form. |
| `/privacy` | The privacy notice (NDPA 2023), shared word for word with the orientation site. Linked from every page's footer and from the consent text. Static; the contact and deletion date come from environment variables. |

### The form: four steps

| Step | Fields (★ = required) |
|---|---|
| 1. About you | Title, Full name ★ (must be at least two words), Email ★, Phone ★ (7–15 digits, optional `+`), Gender ★, Age bracket ★, Profession. **Under 18:** *16 – 21* asks "Are you under 18?" ★; *Below 16* or *Yes* adds a parent/guardian's full name ★ and phone ★ |
| 2. Faith & service | Born again ★ (Yes / No / Not sure / **Prefer not to say**); "When?" appears only for Yes. Six involvement options as toggle cards: going on the outreach, vehicle available, counsellor, follow-up, TKP updates, financial support. Choosing financial support reveals Currency ★ (₦ / ₵ / $ / CFA) and Amount ★. |
| 3. Centre & location | Package ★ (cards), TLC centre ★ (searchable list of 240+ centres; "My center not found" is always shown last and, if chosen, asks which city/centre ★), City ★, State/region ★, Country ★ (searchable), Contact address ★, Church affiliation & address ★, Additional information |
| 4. Review | Every answer grouped, each group with an **Edit** button back to its step, then the **consent** box ★ (privacy notice, faith answers, storage outside Nigeria; links to `/privacy` in a new tab) and, for under-18s, the **parent/guardian agreement** box ★ |

After a successful submission the person sees a confirmation screen with a reference such as `TLC26-7XC25V` (copy button; the letters 0/O/1/I/L are never used), plus "Register someone else" and "Back to home".

**Differences from the old form, on purpose:**
- **Email is required**, because it is what identifies a person for the one-registration rule.
- **Package is required**, so package statistics in the admin are complete.
- "Specify your city here" only appears when the centre is "My center not found".
- Recorded consent replaces the old privacy note: an unticked box that names the faith answers and links to the privacy notice (see below).

### Privacy and consent (NDPA 2023)

The full picture, including what the organisation must do, is in [DATA-PROTECTION.md](DATA-PROTECTION.md). In this app:

- **Privacy notice** at `/privacy` (`src/app/privacy/page.tsx`).
  - Its version, controller, contact and deletion date are in `src/lib/privacy.ts`, read from `PRIVACY_CONTACT_EMAIL`, `PRIVACY_POSTAL_ADDRESS` and `DATA_RETENTION_UNTIL`.
  - A production build fails without `PRIVACY_CONTACT_EMAIL` (`scripts/vercel-migrate.mjs`).
- **Consent is required and recorded.**
  - `consentSchema` in `src/lib/validation.ts` refuses a submission unless `consent` is `true`, on the server as well as in the browser.
  - `submitRegistration` stores `consented_at` and `privacy_notice_version`.
  - TKP news stays a separate opt-in (`more_info_tkp`).
- **Faith answers** (sensitive data): the consent text names them explicitly, and *Prefer not to say* is always available.
- **Under-18s** (`isMinorAnswer` in `src/lib/options.ts`):
  - they need a parent/guardian name and phone (`personalSchema`) and a second agreement box (`consentSchema`);
  - stored as `is_minor`, `guardian_name`, `guardian_phone` and `guardian_consented_at`;
  - `validation.ts` clears the guardian fields when the person isn't a minor.
- **No personal data in logs:** errors go through `logError` (`src/lib/log.ts`), which drops the query parameters Drizzle puts in its messages.
- **The device draft** never stores the agreement boxes and expires after 12 hours.

### One registration per email

The rule is enforced in three layers, so it holds even under concurrent submissions:

1. **Live check in the browser.** When the email field loses focus, the form calls the `checkEmailAvailable` server action and shows a ✓ or an inline "This email is already registered for TLC 2026." Pressing **Continue** on step 1 runs the check again and stops there if the email is taken.
2. **Server check on submit.** `submitRegistration` re-validates the whole payload, then looks the email up before inserting.
3. **Database guarantee.** A unique index on `email` (`registrations_email_unique`); emails are always stored lower-cased, so it is case-insensitive in practice. If two submissions race, SQLite rejects the second (`UNIQUE constraint failed: registrations.email`); the action recognises it and returns the same friendly "already registered" message.

Emails are trimmed and lower-cased before they are stored, so `Ada@Mail.com` and ` ada@mail.com ` count as the same person. Gmail-style aliases (`ada+tlc@gmail.com`, dots) are treated as different addresses.

Tested (on SQLite): the full 4-step flow in Chrome; same email in different case → `DUPLICATE_EMAIL`; three simultaneous submissions with one email → exactly one saved, the other two get `DUPLICATE_EMAIL`; a second visit with a registered email → blocked at step 1.

### UX details worth knowing

- **Errors appear when you press Continue, not when you leave a field.** Showing errors on blur moved the layout between mouse-down and mouse-up, so clicks on the option below were silently lost; testing caught this. Once a field shows an error, it re-checks as you edit and the error clears straight away.
- The email hint line and the "already registered" message are the same height, so the live check never shifts the layout.
- **Continue is never disabled while the email is being checked.** Disabling it swallowed the user's first click; Continue now waits for the check itself and shows "Checking…".
- **Draft autosave:** answers are saved to `localStorage` on this device as people type and restored if the page is reloaded, with a "Start over" link. The draft is deleted on successful submission and **expires after 12 hours**, so details don't linger on shared or café computers. The agreement boxes and honeypot are never saved.
- Every cross-field rule (pledge amount, centre not found, and so on) runs per step. Zod 4 skips object-level refinements while any other field is invalid, so a single schema would have hidden those errors until the last step. `parseRegistration` runs four step schemas and merges their results.
- Searchable combobox: type to filter (accents ignored, "starts with" matches first), ↑/↓ to move, Enter to choose, Esc to close.
- Accessible markup: labels or legends on every control, `aria-invalid` and `aria-describedby` on errors, radio and checkbox semantics under the styled pills and cards, focus rings, `prefers-reduced-motion` respected.
- Mobile-first layout; checked at 390px wide.

### Abuse protection (for public deployment)

| Layer | Where | What it does |
|---|---|---|
| Vercel **BotID** | `src/instrumentation-client.ts` (client), `isBot()` in `src/lib/protection.ts` (server) | Invisible bot check on the form's server actions (POSTs to `/register`). Only consulted when running on Vercel; a bot verdict on submit returns "please refresh and try again" (never a fake success, in case a real person is misjudged). |
| **Honeypot** | hidden `website` field in the form; checked first in `submitRegistration` | Off-screen, `aria-hidden` and skipped by Tab. If a bot fills it, it gets a fake success and nothing is saved. |
| **Rate limits** | `rateLimit()` in `src/lib/protection.ts`, the shared `rate_limits` table | Submissions: 20 per 10 minutes per network. Email checks: 60 per 10 minutes per network; over the limit the check answers "available", revealing nothing, and the final submit still enforces uniqueness. Limits are generous on purpose because mobile carriers and church Wi-Fi share one IP among many people. IPs are stored only as SHA-256 hashes; old windows are cleaned up automatically. If the limiter's database call fails, it lets the request through rather than blocking real users. |
| **Security headers** | `next.config.ts` | HSTS, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, and a CSP with `frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'`. `script-src` is intentionally not restricted so BotID can load. `X-Powered-By` is removed. |

Client IPs come from `x-forwarded-for`, which Vercel sets itself (it can't be spoofed there).

### Deadline

Registration closes at `REGISTRATION_CLOSES_AT` (default `2026-12-18T23:59:00+01:00`, West Africa Time). The check runs both when the page renders and inside `submitRegistration`, so a form left open past the deadline cannot be submitted.

---

## Data model

One SQLite database is shared by the three apps. This repo owns **only** the `registrations` table: `src/db/schema.ts` is its source of truth, and the admin keeps a copy, so update both when this changes. `drizzle.config.ts` limits drizzle-kit to this table (`tablesFilter`) and records migrations in `__drizzle_migrations_registration`, so this repo and the orientation repo never touch each other's tables.

Table `registrations`:

| Column | Notes |
|---|---|
| `id` text (UUID) PK, `reference` unique, `created_at` integer (ms since epoch) | |
| `title`, `full_name`, `email`, `phone`, `gender`, `age_bracket`, `born_again`, `born_again_when`, `profession` | Section 1 |
| `will_participate`, `vehicle_available`, `counsellor`, `follow_up`, `more_info_tkp`, `financial_support` (0/1 integers, booleans in code), `support_currency`, `support_amount` real | Section 2 (currency and amount are null unless pledging) |
| `package`, `center`, `center_other`, `city`, `state_region`, `country`, `contact_address`, `church`, `additional_info` | Section 3 |
| `consented_at` integer (ms), `privacy_notice_version` text | When they ticked the consent box and which notice version (null = registered before the notice) |
| `is_minor` (0/1), `guardian_name`, `guardian_phone`, `guardian_consented_at` | Under-18s: the parent/guardian and when they agreed (null for adults) |

Indexes: unique `email`, unique `reference`, plus `created_at`, `center` and `country` for the dashboard.

Table `rate_limits` (`key`, `window_start`, `count`, primary key on both): fixed-window counters shared by all three apps. Keys are `<action>:<sha256 of IP or email>`. No repo owns it: `src/lib/protection.ts` creates it on first use (`src/db/rate-limits.ts`, identical in all three repos).

Migrations live in `drizzle/` (`0000_init.sql` creates `registrations`; `0001_privacy_consent.sql` adds the consent and guardian columns and marks earlier *Below 16* registrations as under-18). Use `db:push` locally and `db:migrate` for production.

**Moving from the old PostgreSQL database:** `npm run db:import-postgres -- "postgres://…"` copies every registration (ids and references kept) into the database in `TURSO_DATABASE_URL`. It is safe to re-run; existing rows are skipped. Locally all 301 rows were imported this way.

---

## Project structure

```
src/
  app/
    layout.tsx                  fonts (Geist + Fraunces), metadata
    globals.css                 theme tokens (pine / gold / berry), input styles, night-sky hero
    page.tsx                    landing page
    privacy/page.tsx            privacy notice (identical in tlc_orientation)
    register/
      page.tsx                  static shell + per-request open/closed gate
      registration-form.tsx     the 4-step form, review, success screen, draft autosave
      actions.ts                server actions: checkEmailAvailable, submitRegistration
  instrumentation-client.ts     Vercel BotID client setup
  components/
    site-header.tsx
    site-footer.tsx             footer with the privacy-notice link (identical in tlc_orientation)
    form/field.tsx              label / hint / error wrapper
    form/choice.tsx             RadioPills, RadioCards, ToggleCard
    form/combobox.tsx           searchable single-select
  db/
    schema.ts                   `registrations` table (source of truth)
    rate-limits.ts              shared `rate_limits` table (identical in all three repos)
    index.ts                    libSQL client + Drizzle (server-only)
  lib/
    options.ts                  titles, age brackets, packages, 240+ centres, countries
    validation.ts               Zod step schemas + parseRegistration (consent, under-18 rules)
    privacy.ts                  notice version, controller, privacy contact, retention date (identical in tlc_orientation)
    log.ts                      logError: error logging without personal data (identical in tlc_orientation)
    deadline.ts                 closing-time helpers
    protection.ts               client IP, rate limiter, BotID check (identical in all three repos)
scripts/seed.ts                 development sample data (refuses non-local databases)
scripts/import-postgres.ts      one-off copy of registrations from the old PostgreSQL database
drizzle/                        SQL migrations (db:generate / db:migrate)
drizzle.config.ts
next.config.ts                  security headers
vercel.json                     pins functions to London (lhr1); put the Turso database nearby
```

---

## Running locally

```bash
cp .env.example .env.local      # TURSO_DATABASE_URL=file:../tlc.db (a file beside the three app folders)
npm install
npm run db:push                 # create/update the registrations table
npm run db:seed -- 300          # optional: 300 sample registrations (emails end in @example.test)
npm run dev                     # http://localhost:3000
```

| Script | Purpose |
|---|---|
| `dev` / `build` / `start` | Next.js |
| `db:push` | Apply `schema.ts` to the database directly (local development) |
| `db:generate` | Write a new SQL migration in `drizzle/` after changing `schema.ts` |
| `db:migrate` | Apply pending migrations (production: run with the Turso `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`) |
| `db:import-postgres` | One-off import from the old PostgreSQL database (see Data model) |
| `db:studio` | Drizzle Studio, a browser UI for the database |
| `db:seed` | Insert sample data: `npm run db:seed -- 300`. Refuses when `NODE_ENV=production` or when `TURSO_DATABASE_URL` isn't a local `file:` database (override with `--allow-remote` for a throwaway database). |
| `typecheck` | `tsc --noEmit` |
| `lint` | ESLint. On Node < 20.12 the default formatter crashes; use `npx eslint src -f json` or upgrade Node. |

Remove sample data: `DELETE FROM registrations WHERE email LIKE '%@example.test';`

### Environment variables

| Name | Required | Purpose |
|---|---|---|
| `TURSO_DATABASE_URL` | yes | `file:../tlc.db` locally; the shared Turso URL (`libsql://…`) in production, the same in all three projects. |
| `TURSO_AUTH_TOKEN` | with Turso | Turso token (`turso db tokens create tlc`). |
| `REGISTRATION_CLOSES_AT` | no | ISO 8601 date-time with offset; defaults to 18 Dec 2026 23:59 WAT |
| `PRIVACY_CONTACT_EMAIL` | **yes on Vercel Production** | The privacy inbox shown on `/privacy`; the production build fails without it |
| `PRIVACY_POSTAL_ADDRESS` | no | Postal address shown on `/privacy` |
| `DATA_RETENTION_UNTIL` | no | `YYYY-MM-DD` by which TLC 2026 data is deleted (default `2027-06-30`); same value in all three projects |

---

## Notes for Next.js 16.5

**Tailwind is wired in through `next.config.ts`.** The `turbopack.rules` entry that runs `*.css` through `@tailwindcss/turbopack` must stay; there is no `postcss.config`. Without it the build still succeeds but warns `Unknown at rule: @theme` / `@utility`, and the site ships unstyled.


This version prerenders by default and refuses to build if request-time data is read outside `<Suspense>`. Consequences in this code:
- `/register` reads the deadline inside `RegistrationGate`, wrapped in `<Suspense>` and preceded by `await connection()`.
- Avoid a bare `new Date()` in components that are prerendered (the landing page footer year is a literal for this reason).
- Read the bundled docs in `node_modules/next/dist/docs/` before using unfamiliar APIs (see `AGENTS.md`).

## Deploying

See [DEPLOYMENT.md](DEPLOYMENT.md) for the step-by-step Vercel guide, the security overview and how schema changes flow to the admin repo. [DATA-PROTECTION.md](DATA-PROTECTION.md) covers the privacy notice, consent, under-18s, retention, people's requests and the organisation's NDPA checklist. [PRODUCT.md](PRODUCT.md) describes every app, user flow and action, with a test checklist and the roadmap.

## Known limitations / next steps

- No confirmation email is sent yet. That needs an email provider (e.g. Resend or Postmark); the natural place is right after the insert in `submitRegistration`.
- People cannot edit their registration after submitting; an admin can delete it so they can register again.
- A parent/guardian's agreement is recorded, not verified; centre coordinators call the guardian (DATA-PROTECTION.md, task D9).
