import { loadEnvConfig } from "@next/env";
import { defineConfig } from "drizzle-kit";

// Baca .env.local / .env seperti Next.js.
loadEnvConfig(process.cwd());

// drizzle-kit memakai koneksi langsung (tanpa pooler) untuk migrasi.
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED belum di-set");

export default defineConfig({
  dialect: "postgresql",
  schema: "./db/schema.ts",
  out: "./db/migrations",
  dbCredentials: { url },
  strict: true,
  verbose: true,
});
