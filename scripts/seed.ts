/**
 * Development only: inserts sample registrations so the admin dashboard has
 * something to show. Every sample email ends in @example.test, so they are
 * easy to find and delete:
 *   DELETE FROM registrations WHERE email LIKE '%@example.test';
 * Refuses anything but a local SQLite file unless --allow-remote is passed.
 *
 * Usage: npm run db:seed -- 300
 */
import { config } from "dotenv";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { registrations, type NewRegistration } from "../src/db/schema";
import { AGE_BRACKETS, BORN_AGAIN, CENTERS, GENDERS, PACKAGES, TITLES } from "../src/lib/options";

config({ path: ".env.local" });
config();

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed sample data with NODE_ENV=production.");
  process.exit(1);
}

// Never write fake people into the hosted (production) database by accident.
const url = process.env.TURSO_DATABASE_URL ?? "file:../tlc.db";
if (!url.startsWith("file:") && !process.argv.includes("--allow-remote")) {
  console.error(`Refusing to seed: TURSO_DATABASE_URL points at "${url.split("@").pop()}", not a local SQLite file.`);
  console.error("If this really is a throwaway database, re-run with --allow-remote.");
  process.exit(1);
}

const count = Number(process.argv.find((a) => /^\d+$/.test(a)) ?? 250);
const FIRST = ["Ada", "Tunde", "Ngozi", "Kwame", "Esther", "Samuel", "Grace", "David", "Amina", "John", "Blessing", "Femi", "Ruth", "Emeka", "Abena", "Joseph", "Mercy", "Daniel", "Funmi", "Peter"];
const LAST = ["Okonkwo", "Adeyemi", "Mensah", "Bello", "Okafor", "Owusu", "Eze", "Ibrahim", "Adebayo", "Boateng", "Nwosu", "Ogunleye", "Kamara", "Mukasa", "Ndlovu"];
const COUNTRY_FOR: Record<string, string> = {
  Ghana: "Ghana", Cameroon: "Cameroon", Uganda: "Uganda", Kenya: "Kenya", Togo: "Togo",
  "Sierra Leone": "Sierra Leone", "Benin Republic": "Benin", Chad: "Chad", "South Africa": "South Africa",
  "United Kingdom": "United Kingdom", USA: "United States",
};

const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
// Skew toward a few large centres, as real data would be.
const popular = ["Ibadan North, Oyo State", "Lagos Mainland, Lagos State", "Abuja, Central – Kubwa, FCT", "Accra, Ghana", "Ilorin Hqrts, Kwara State", "Osogbo, Osun State", "Kampala, Uganda"];
const centerPool = CENTERS.filter((c) => c !== "My center not found");

async function main() {
  const db = drizzle(createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN }));
  const rows: NewRegistration[] = [];
  const now = Date.now();
  for (let i = 0; i < count; i++) {
    const first = pick(FIRST);
    const last = pick(LAST);
    const center = Math.random() < 0.55 ? pick(popular) : pick(centerPool);
    const suffix = center.split(",").pop()!.trim();
    const country = COUNTRY_FOR[suffix] ?? "Nigeria";
    // More registrations closer to the deadline.
    const daysAgo = Math.floor(Math.pow(Math.random(), 1.8) * 40);
    const financial = Math.random() < 0.3;
    rows.push({
      reference: `TLC26-S${String(i).padStart(5, "0")}`,
      createdAt: new Date(now - daysAgo * 86_400_000 - Math.random() * 86_400_000),
      title: Math.random() < 0.7 ? pick(TITLES) : null,
      fullName: `${first} ${last}`,
      email: `${first}.${last}.${i}@example.test`.toLowerCase(),
      phone: `+234 80${Math.floor(10000000 + Math.random() * 89999999)}`,
      gender: pick(GENDERS),
      ageBracket: pick(AGE_BRACKETS.slice(1, 6)),
      bornAgain: Math.random() < 0.85 ? "Yes" : pick(BORN_AGAIN),
      profession: pick(["Teacher", "Student", "Engineer", "Nurse", "Trader", "Accountant", null]),
      willParticipate: Math.random() < 0.85,
      vehicleAvailable: Math.random() < 0.2,
      counsellor: Math.random() < 0.35,
      followUp: Math.random() < 0.4,
      moreInfoTkp: Math.random() < 0.5,
      financialSupport: financial,
      supportCurrency: financial ? (country === "Ghana" ? "GHS" : country === "Nigeria" ? "NGN" : "USD") : null,
      supportAmount: financial ? (country === "Nigeria" ? 5000 : 20) * (1 + Math.floor(Math.random() * 10)) : null,
      package: Math.random() < 0.7 ? PACKAGES[0].value : pick(PACKAGES).value,
      center,
      city: center.split(",")[0],
      stateRegion: suffix,
      country,
      contactAddress: `${Math.floor(Math.random() * 90) + 1} Sample Street`,
      church: pick(["RCCG", "Deeper Life Bible Church", "Living Faith Church", "Anglican Communion", "Baptist Church", "ECWA"]),
    });
  }
  // Batches keep each statement under SQLite's bound-parameter limit.
  for (let i = 0; i < rows.length; i += 25) await db.insert(registrations).values(rows.slice(i, i + 25)).onConflictDoNothing();
  console.log(`Seeded ${rows.length} sample registrations into ${url}.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
