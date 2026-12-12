import "server-only";

// This file is IDENTICAL in the registration and orientation repositories.
// The admin has the retention part in its own src/lib/retention.ts.

/**
 * Version of the privacy notice (/privacy). Stored with every consent, so we can
 * show which wording each person agreed to. Change it whenever the notice's
 * meaning changes (new data, new purpose, new provider, new retention date).
 */
export const PRIVACY_NOTICE_VERSION = "2026-12-12";

/** The data controller: who decides why and how TLC personal data is used. */
export const CONTROLLER = "The Kingdom Projects (TKP)";

/** Default retention date if DATA_RETENTION_UNTIL isn't set: about six months after the outreach. */
const DEFAULT_RETENTION_UNTIL = "2027-06-30";

/**
 * The date by which TLC 2026 registration and orientation records are deleted
 * (DATA_RETENTION_UNTIL, YYYY-MM-DD). Shown in the privacy notice; the admin's
 * Privacy page enforces it. Keep it the same in all three Vercel projects.
 */
export function retentionUntil(): Date {
  const raw = process.env.DATA_RETENTION_UNTIL?.trim() || DEFAULT_RETENTION_UNTIL;
  const date = new Date(`${raw}T23:59:59+01:00`);
  return Number.isNaN(date.getTime()) ? new Date(`${DEFAULT_RETENTION_UNTIL}T23:59:59+01:00`) : date;
}

/**
 * Where people send privacy questions and requests. PRIVACY_CONTACT_EMAIL is
 * required on Production (scripts/vercel-migrate.mjs fails the build without it).
 */
export function privacyContact() {
  return {
    email: process.env.PRIVACY_CONTACT_EMAIL?.trim() || null,
    address: process.env.PRIVACY_POSTAL_ADDRESS?.trim() || null,
  };
}

export const formatLongDate = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Africa/Lagos" }).format(d);
