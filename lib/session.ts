import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";

export type CurrentUser = {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
};

/**
 * Data Access Layer: satu-satunya cara halaman/action dashboard membaca user.
 * Sesi divalidasi Clerk (JWT, tanpa round trip); redirect ke /login jika belum masuk.
 * Di-dedupe per request.
 */
export const requireUser = cache(async (): Promise<CurrentUser> => {
  const { userId } = await auth();
  if (!userId) redirect("/login");
  return ensureLocalUser(userId);
});

/**
 * Baris `users` lokal (dibutuhkan FK events/payments). Jika belum ada, profil diambil sekali dari
 * Clerk Backend API lalu disimpan; request berikutnya cukup satu SELECT.
 */
async function ensureLocalUser(userId: string): Promise<CurrentUser> {
  const db = getDb();
  const [existing] = await db
    .select({ id: users.id, name: users.name, email: users.email, image: users.image })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (existing) return existing;

  const clerkUser = await currentUser();
  // JWT masih membawa userId tapi akun Clerk tidak ditemukan -> arahkan dengan session_reset=1
  // agar proxy tidak langsung memantulkan kembali ke /events (cegah loop redirect).
  if (!clerkUser) redirect("/login?session_reset=1");

  const fullName = [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ");
  const profile = {
    name: fullName || clerkUser.username || null,
    email: clerkUser.primaryEmailAddress?.emailAddress ?? null,
    image: clerkUser.imageUrl || null,
  };

  // Dua tab yang dibuka bersamaan bisa sama-sama sampai di sini: upsert supaya tidak bentrok.
  const [row] = await db
    .insert(users)
    .values({ id: userId, ...profile })
    .onConflictDoUpdate({ target: users.id, set: profile })
    .returning({ id: users.id, name: users.name, email: users.email, image: users.image });
  return row;
}
