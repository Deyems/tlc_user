import "server-only";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { libsql?: Client };

/**
 * One SQLite database shared by the TLC apps:
 *  - locally a file next to the app folders ("file:../tlc.db"),
 *  - in production a Turso database ("libsql://…" + TURSO_AUTH_TOKEN).
 * Turso speaks HTTP, so there are no connection pools to manage on serverless.
 */
function makeClient(): Client {
  const url = process.env.TURSO_DATABASE_URL;
  // On Vercel there is no local file to fall back to: fail with the real cause.
  if (!url && process.env.VERCEL === "1") throw new Error("TURSO_DATABASE_URL is not set (the Turso database URL)");
  return createClient({ url: url ?? "file:../tlc.db", authToken: process.env.TURSO_AUTH_TOKEN });
}

const client = globalForDb.libsql ?? makeClient();

if (!globalForDb.libsql) globalForDb.libsql = client;

export const db = drizzle(client, { schema });
export { schema };
