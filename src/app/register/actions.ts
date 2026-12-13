"use server";

import { randomInt } from "node:crypto";
import { sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { isRegistrationOpen } from "@/lib/deadline";
import { logError } from "@/lib/log";
import { PRIVACY_NOTICE_VERSION } from "@/lib/privacy";
import { clientIp, isBot, rateLimit } from "@/lib/protection";
import { emailSchema, parseRegistration, type FieldErrorMap } from "@/lib/validation";

export type SubmitResult =
  | { ok: true; reference: string; firstName: string; email: string }
  | {
      ok: false;
      code: "DUPLICATE_EMAIL" | "VALIDATION" | "CLOSED" | "RATE_LIMITED" | "SERVER";
      message: string;
      fieldErrors?: FieldErrorMap;
    };

const REF_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O/1/I/L

function makeReference() {
  let s = "";
  for (let i = 0; i < 6; i++) s += REF_ALPHABET[randomInt(REF_ALPHABET.length)];
  return `TLC26-${s}`;
}

/**
 * Which unique index a SQLite insert violated ("email" / "reference"), whether or
 * not the driver error is wrapped by Drizzle. Null for any other error.
 * SQLite reports e.g. "UNIQUE constraint failed: registrations.email".
 */
function uniqueViolation(err: unknown): "email" | "reference" | null {
  for (let e: unknown = err, depth = 0; e && depth < 5; e = (e as { cause?: unknown }).cause, depth++) {
    const msg = String((e as { message?: unknown }).message ?? "");
    if (!msg.includes("UNIQUE constraint failed")) continue;
    if (msg.includes("registrations.email")) return "email";
    if (msg.includes("registrations.reference")) return "reference";
  }
  return null;
}

async function emailExists(email: string) {
  const rows = await db
    .select({ id: schema.registrations.id })
    .from(schema.registrations)
    .where(sql`lower(${schema.registrations.email}) = ${email.toLowerCase()}`)
    .limit(1);
  return rows.length > 0;
}

const DUPLICATE_MESSAGE =
  "This email address has already been used to register for TLC 2026. Each person can register only once.";

/** Live check used by the form when the user leaves the email field. */
export async function checkEmailAvailable(email: string): Promise<{ available: boolean }> {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) return { available: true }; // format errors are shown client-side
  // Limit lookups so the check can't be used to test lists of addresses.
  // Generous because many users can share one IP (mobile carrier NAT, church Wi-Fi).
  // When limited we answer "available"; the final submit still enforces uniqueness.
  if ((await isBot()) || !(await rateLimit("email-check", await clientIp(), 60, 600))) {
    return { available: true };
  }
  try {
    return { available: !(await emailExists(parsed.data)) };
  } catch (err) {
    logError("checkEmailAvailable failed", err);
    return { available: true }; // never block the user on a failed pre-check; submit re-checks
  }
}

export async function submitRegistration(input: unknown): Promise<SubmitResult> {
  if (!isRegistrationOpen()) {
    return { ok: false, code: "CLOSED", message: "Registration for TLC 2026 has closed." };
  }

  // Honeypot: a field real people never see. Simple bots that fill it get a
  // fake success (so they don't retry) and nothing is saved.
  const honeypot = (input as { website?: unknown } | null)?.website;
  if (typeof honeypot === "string" && honeypot.trim()) {
    return { ok: true, reference: makeReference(), firstName: "there", email: "your email address" };
  }

  // Vercel BotID. Answer honestly so a misjudged real person knows to retry.
  if (await isBot()) {
    return {
      ok: false,
      code: "SERVER",
      message: "We couldn't verify your browser. Please refresh the page and try again.",
    };
  }

  if (!(await rateLimit("submit", await clientIp(), 20, 600))) {
    return {
      ok: false,
      code: "RATE_LIMITED",
      message: "Too many registrations from this network in the last few minutes. Please wait a little and try again.",
    };
  }

  const parsed = parseRegistration(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "VALIDATION",
      message: "Some answers need your attention.",
      fieldErrors: parsed.errors,
    };
  }
  const data = parsed.data;

  try {
    // Friendly early exit. The unique index below is what actually guarantees it.
    if (await emailExists(data.email)) {
      return {
        ok: false,
        code: "DUPLICATE_EMAIL",
        message: DUPLICATE_MESSAGE,
        fieldErrors: { email: "This email has already been registered" },
      };
    }

    for (let attempt = 0; attempt < 3; attempt++) {
      const reference = makeReference();
      try {
        // parseRegistration has checked the consent box (and the guardian's, for under-18s).
        const now = new Date();
        await db.insert(schema.registrations).values({
          ...data,
          supportAmount: data.supportAmount === null ? null : Number(data.supportAmount),
          reference,
          consentedAt: now,
          privacyNoticeVersion: PRIVACY_NOTICE_VERSION,
          guardianConsentedAt: data.isMinor ? now : null,
        });
        return { ok: true, reference, firstName: data.fullName.split(/\s+/)[0], email: data.email };
      } catch (err) {
        const violated = uniqueViolation(err);
        if (violated === "email") {
          return {
            ok: false,
            code: "DUPLICATE_EMAIL",
            message: DUPLICATE_MESSAGE,
            fieldErrors: { email: "This email has already been registered" },
          };
        }
        if (violated === "reference") continue; // retry with a new reference
        throw err;
      }
    }
    throw new Error("Could not generate a unique reference");
  } catch (err) {
    logError("submitRegistration failed", err);
    return {
      ok: false,
      code: "SERVER",
      message: "We couldn't save your registration just now. Please try again in a moment.",
    };
  }
}
