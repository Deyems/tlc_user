# TLC 2026 — Registration site

The public site where people register for **Touching Lives at Christmas (TLC) 2026**. It replaces the old form at `forms.tkpmission.org/program/touching-lives-at-christmas/register`, collects the same information, and adds a guided multi-step flow, live validation and **one registration per email address**.

- Framework: Next.js 16 (App Router), React 19, Tailwind CSS 4
- Data: PostgreSQL via Drizzle ORM (`pg` driver)
- Validation: Zod 4 (the same schemas run in the browser and on the server)
- Forms: React Hook Form
- Runs on port **3000** in development

The admin dashboard in `../admin` reads the same database.

---

## What has been built

### Pages

| Route | What it does |
|---|---|
| `/` | Landing page: hero, closing date, the three TLC packages (Macro / Midi / Mini), "How registration works", call to action. Fully static. |
| `/register` | The registration form. The page shell is static; whether registration is still open is checked **per request**, inside a `<Suspense>` boundary. After the deadline it shows a "Registration has closed" panel instead of the form. |

### The form: four steps

| Step | Fields (★ = required) |
|---|---|
| 1. About you | Title, Full name ★ (must be at least two words), Email ★, Phone ★ (7–15 digits, optional `+`), Gender ★, Age bracket ★, Profession |
| 2. Faith & service | Born again ★ (Yes / No / Not sure); "When?" appears only for Yes. Six involvement options as toggle cards: going on the outreach, vehicle available, counsellor, follow-up, TKP updates, financial support. Choosing financial support reveals Currency ★ (₦ / ₵ / $ / CFA) and Amount ★. |
| 3. Centre & location | Package ★ (cards), TLC centre ★ (searchable list of 240+ centres; "My center not found" is always shown last and, if chosen, asks which city/centre ★), City ★, State/region ★, Country ★ (searchable), Contact address ★, Church affiliation & address ★, Additional information |
| 4. Review | Every answer grouped, each group with an **Edit** button back to its step, and a confirmation checkbox ★ |

After a successful submission the person sees a confirmation screen with a reference such as `TLC26-7XC25V` (copy button; the letters 0/O/1/I/L are never used), plus "Register someone else" and "Back to home".

**Differences from the old form, on purpose:**
- **Email is required**, because it is what identifies a person for the one-registration rule.
- **Package is required**, so package statistics in the admin are complete.
- "Specify your city here" only appears when the centre is "My center not found".
- A confirmation checkbox replaces the privacy note at the bottom.

### One registration per email

The rule is enforced in three layers, so it holds even under concurrent submissions:

1. **Live check in the browser.** When the email field loses focus, the form calls the `checkEmailAvailable` server action and shows a ✓ or an inline "This email is already registered for TLC 2026." Pressing **Continue** on step 1 runs the check again and stops there if the email is taken.
2. **Server check on submit.** `submitRegistration` re-validates the whole payload, then looks the email up before inserting.
3. **Database guarantee.** A unique index on `lower(email)` (`registrations_email_lower_unique`). If two submissions race, Postgres rejects the second; the action recognises the unique-violation (`23505`) and returns the same friendly "already registered" message.

Emails are trimmed and lower-cased before they are stored, so `Ada@Mail.com` and ` ada@mail.com ` count as the same person. Gmail-style aliases (`ada+tlc@gmail.com`, dots) are treated as different addresses.

Tested: same email in different case → rejected; three simultaneous submissions with one email → exactly one saved; a second visit with a registered email → blocked at step 1.

### UX details worth knowing

- **Errors appear when you press Continue, not when you leave a field.** Showing errors on blur moved the layout between mouse-down and mouse-up, so clicks on the option below were silently lost; testing caught this. Once a field shows an error, it re-checks as you edit and the error clears straight away.
- The email hint line and the "already registered" message are the same height, so the live check never shifts the layout.
- **Continue is never disabled while the email is being checked.** Disabling it swallowed the user's first click; Continue now waits for the check itself and shows "Checking…".
- **Draft autosave:** answers are saved to `localStorage` on this device as people type and restored if the page is reloaded, with a "Start over" link. The draft is deleted on successful submission. The confirmation checkbox is never saved.
- Every cross-field rule (pledge amount, centre not found, and so on) runs per step. Zod 4 skips object-level refinements while any other field is invalid, so a single schema would have hidden those errors until the last step. `parseRegistration` runs four step schemas and merges their results.
- Searchable combobox: type to filter (accents ignored, "starts with" matches first), ↑/↓ to move, Enter to choose, Esc to close.
- Accessible markup: labels or legends on every control, `aria-invalid` and `aria-describedby` on errors, radio and checkbox semantics under the styled pills and cards, focus rings, `prefers-reduced-motion` respected.
- Mobile-first layout; checked at 390px wide.

### Deadline

Registration closes at `REGISTRATION_CLOSES_AT` (default `2026-12-18T23:59:00+01:00`, West Africa Time). The check runs both when the page renders and inside `submitRegistration`, so a form left open past the deadline cannot be submitted.

---

## Data model

`src/db/schema.ts` is the **source of truth** for the database. The admin keeps a copy, so update both when this changes.

Table `registrations`:

| Column | Notes |
|---|---|
| `id` uuid PK, `reference` unique, `created_at` timestamptz | |
| `title`, `full_name`, `email`, `phone`, `gender`, `age_bracket`, `born_again`, `born_again_when`, `profession` | Section 1 |
| `will_participate`, `vehicle_available`, `counsellor`, `follow_up`, `more_info_tkp`, `financial_support` (booleans), `support_currency`, `support_amount` numeric(14,2) | Section 2 (currency and amount are null unless pledging) |
| `package`, `center`, `center_other`, `city`, `state_region`, `country`, `contact_address`, `church`, `additional_info` | Section 3 |

Indexes: unique `lower(email)`, unique `reference`, plus `created_at`, `center` and `country` for the dashboard.

---

## Project structure

```
src/
  app/
    layout.tsx                  fonts (Geist + Fraunces), metadata
    globals.css                 theme tokens (pine / gold / berry), input styles, night-sky hero
    page.tsx                    landing page
    register/
      page.tsx                  static shell + per-request open/closed gate
      registration-form.tsx     the 4-step form, review, success screen, draft autosave
      actions.ts                server actions: checkEmailAvailable, submitRegistration
  components/
    site-header.tsx
    form/field.tsx              label / hint / error wrapper
    form/choice.tsx             RadioPills, RadioCards, ToggleCard
    form/combobox.tsx           searchable single-select
  db/
    schema.ts                   Drizzle table definition (source of truth)
    index.ts                    pg Pool + Drizzle client (server-only)
  lib/
    options.ts                  titles, age brackets, packages, 240+ centres, countries
    validation.ts               Zod step schemas + parseRegistration
    deadline.ts                 closing-time helpers
scripts/seed.ts                 development sample data
drizzle.config.ts
```

---

## Running locally

```bash
cp .env.example .env.local      # set DATABASE_URL
npm install
npm run db:push                 # create/update the table from src/db/schema.ts
npm run db:seed -- 300          # optional: 300 sample registrations (emails end in @example.test)
npm run dev                     # http://localhost:3000
```

| Script | Purpose |
|---|---|
| `dev` / `build` / `start` | Next.js |
| `db:push` | Apply `schema.ts` to the database (development) |
| `db:studio` | Drizzle Studio, a browser UI for the database |
| `db:seed` | Insert sample data (refuses when `NODE_ENV=production`) |
| `typecheck` | `tsc --noEmit` |
| `lint` | ESLint. On Node < 20.12 the default formatter crashes; use `npx eslint src -f json` or upgrade Node. |

Remove sample data: `DELETE FROM registrations WHERE email LIKE '%@example.test';`

### Environment variables

| Name | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | PostgreSQL connection string (same database as the admin) |
| `REGISTRATION_CLOSES_AT` | no | ISO 8601 date-time with offset; defaults to 18 Dec 2026 23:59 WAT |

---

## Notes for Next.js 16.5

This version prerenders by default and refuses to build if request-time data is read outside `<Suspense>`. Consequences in this code:
- `/register` reads the deadline inside `RegistrationGate`, wrapped in `<Suspense>` and preceded by `await connection()`.
- Avoid a bare `new Date()` in components that are prerendered (the landing page footer year is a literal for this reason).
- Read the bundled docs in `node_modules/next/dist/docs/` before using unfamiliar APIs (see `AGENTS.md`).

## Known limitations / next steps

- No confirmation email is sent yet. That needs an email provider (e.g. Resend or Postmark); the natural place is right after the insert in `submitRegistration`.
- People cannot edit their registration after submitting; an admin can delete it so they can register again.
