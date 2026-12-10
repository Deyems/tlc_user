/**
 * One-off: copies every registration from the OLD PostgreSQL database into the
 * SQLite/Turso database in TURSO_DATABASE_URL. Safe to re-run: rows that already exist
 * (same id, reference or email) are skipped. Ids and references are kept.
 *
 *   npm run db:import-postgres -- "postgres://user:pass@host/db"
 *
 * The target table must exist first (`npm run db:migrate`).
 */
import { config } from "dotenv";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { Client as PgClient } from "pg";
import { registrations, type NewRegistration } from "../src/db/schema";

config({ path: ".env.local" });
config();

const source = process.argv.slice(2).find((a) => /^postgres(ql)?:\/\//.test(a));
if (!source) {
  console.error('Usage: npm run db:import-postgres -- "postgres://user:pass@host/db"');
  process.exit(1);
}
const target = process.env.TURSO_DATABASE_URL ?? "file:../tlc.db";

async function main() {
  const pg = new PgClient({ connectionString: source });
  await pg.connect();
  const { rows } = await pg.query("select * from registrations order by created_at");
  await pg.end();

  const mapped: NewRegistration[] = rows.map((r) => ({
    id: r.id,
    reference: r.reference,
    createdAt: new Date(r.created_at),
    title: r.title,
    fullName: r.full_name,
    email: r.email,
    phone: r.phone,
    gender: r.gender,
    ageBracket: r.age_bracket,
    bornAgain: r.born_again,
    bornAgainWhen: r.born_again_when,
    profession: r.profession,
    willParticipate: r.will_participate,
    vehicleAvailable: r.vehicle_available,
    counsellor: r.counsellor,
    followUp: r.follow_up,
    moreInfoTkp: r.more_info_tkp,
    financialSupport: r.financial_support,
    supportCurrency: r.support_currency,
    supportAmount: r.support_amount === null ? null : Number(r.support_amount),
    package: r.package,
    center: r.center,
    centerOther: r.center_other,
    city: r.city,
    stateRegion: r.state_region,
    country: r.country,
    contactAddress: r.contact_address,
    church: r.church,
    additionalInfo: r.additional_info,
  }));

  const db = drizzle(createClient({ url: target, authToken: process.env.TURSO_AUTH_TOKEN }));
  let inserted = 0;
  for (let i = 0; i < mapped.length; i += 25) {
    const res = await db.insert(registrations).values(mapped.slice(i, i + 25)).onConflictDoNothing();
    inserted += res.rowsAffected;
  }
  console.log(`Read ${mapped.length} registrations from PostgreSQL; inserted ${inserted} new into ${target.split("@").pop()}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
