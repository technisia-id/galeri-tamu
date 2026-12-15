import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Database = NeonHttpDatabase<typeof schema>;

let instance: Database | undefined;

// Dibuat saat dipakai pertama kali, bukan saat modul di-import, supaya
// `next build` tidak gagal ketika DATABASE_URL belum tersedia.
export function getDb(): Database {
  if (!instance) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL belum di-set");
    instance = drizzle({ client: neon(url), schema });
  }
  return instance;
}
