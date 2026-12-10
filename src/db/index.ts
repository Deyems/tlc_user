import "server-only";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { libsql?: Client };

/**
 * One SQLite database shared by the TLC apps:
 *  - locally a file next to the app folders ("file:../tlc.db"),
 *  - in production a Turso database ("libsql://…" + DATABASE_AUTH_TOKEN).
 * Turso speaks HTTP, so there are no connection pools to manage on serverless.
 */
const client =
  globalForDb.libsql ??
  createClient({
    url: process.env.DATABASE_URL ?? "file:../tlc.db",
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });

if (!globalForDb.libsql) globalForDb.libsql = client;

export const db = drizzle(client, { schema });
export { schema };
