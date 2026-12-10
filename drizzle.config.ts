import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

config({ path: ".env.local" });
config();

// The database is shared with the orientation app. This repo owns only the
// `registrations` table: tablesFilter keeps `db:push` from touching the others,
// and a separate migrations table keeps the two repos' migration histories apart.
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "turso",
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL ?? "file:../tlc.db",
    authToken: process.env.TURSO_AUTH_TOKEN,
  },
  tablesFilter: ["registrations"],
  migrations: { table: "__drizzle_migrations_registration" },
});
