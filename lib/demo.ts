import "server-only";
import { and, count, desc, eq, inArray, lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { demoLikes, demoPosts, type DemoModerationMeta } from "@/db/schema";
import { deleteObject, publicObjectUrl } from "./r2";

export type DemoPostItem = {
  id: string;
  authorName: string;
  caption: string | null;
  displayUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
  likesCount: number;
  likedByMe: boolean;
  moderationEngine: string;
  createdAt: string;
};

export type DemoFeedPage = {
  items: DemoPostItem[];
  nextCursor: string | null;
};

const PAGE_SIZE = 18;

function mediaUrl(key: string): string {
  return publicObjectUrl(key) ?? `/api/r2/${key}`;
}

export async function listDemoPosts(opts: {
  cursor?: string | null;
  guestToken?: string | null;
  limit?: number;
}): Promise<DemoFeedPage> {
  const limit = Math.min(Math.max(opts.limit ?? PAGE_SIZE, 1), 36);
  const db = getDb();
  const rows = await db
    .select()
    .from(demoPosts)
    .where(opts.cursor ? lt(demoPosts.id, opts.cursor) : undefined)
    .orderBy(desc(demoPosts.id))
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const nextCursor = hasMore ? pageRows[pageRows.length - 1]?.id ?? null : null;

  let likedIds = new Set<string>();
  if (opts.guestToken && pageRows.length > 0) {
    const likes = await db
      .select({ postId: demoLikes.postId })
      .from(demoLikes)
      .where(
        and(
          eq(demoLikes.guestToken, opts.guestToken),
          inArray(
            demoLikes.postId,
            pageRows.map((r) => r.id),
          ),
        ),
      );
    likedIds = new Set(likes.map((l) => l.postId));
  }

  return {
    items: pageRows.map((row) => ({
      id: row.id,
      authorName: row.authorName,
      caption: row.caption,
      displayUrl: mediaUrl(row.displayKey),
      thumbUrl: mediaUrl(row.thumbKey),
      width: row.width,
      height: row.height,
      likesCount: row.likesCount,
      likedByMe: likedIds.has(row.id),
      moderationEngine: row.moderation?.engine ?? "bot",
      createdAt: row.createdAt.toISOString(),
    })),
    nextCursor,
  };
}

export async function countDemoPosts(): Promise<number> {
  const [row] = await getDb().select({ total: count() }).from(demoPosts);
  return Number(row?.total ?? 0);
}

export async function createDemoPost(input: {
  id: string;
  guestToken: string;
  authorName: string;
  caption: string | null;
  displayKey: string;
  thumbKey: string;
  width: number;
  height: number;
  moderation: DemoModerationMeta;
}): Promise<DemoPostItem> {
  const [row] = await getDb()
    .insert(demoPosts)
    .values({
      id: input.id,
      guestToken: input.guestToken,
      authorName: input.authorName,
      caption: input.caption,
      displayKey: input.displayKey,
      thumbKey: input.thumbKey,
      width: input.width,
      height: input.height,
      moderation: input.moderation,
    })
    .returning();

  return {
    id: row.id,
    authorName: row.authorName,
    caption: row.caption,
    displayUrl: mediaUrl(row.displayKey),
    thumbUrl: mediaUrl(row.thumbKey),
    width: row.width,
    height: row.height,
    likesCount: row.likesCount,
    likedByMe: false,
    moderationEngine: row.moderation.engine,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function toggleDemoLike(
  postId: string,
  guestToken: string,
): Promise<{ ok: true; liked: boolean; likesCount: number } | { ok: false }> {
  const db = getDb();
  const [existingPost] = await db.select({ id: demoPosts.id }).from(demoPosts).where(eq(demoPosts.id, postId)).limit(1);
  if (!existingPost) return { ok: false };

  const deleted = await db
    .delete(demoLikes)
    .where(and(eq(demoLikes.postId, postId), eq(demoLikes.guestToken, guestToken)))
    .returning({ postId: demoLikes.postId });

  if (deleted.length > 0) {
    const [updated] = await db
      .update(demoPosts)
      .set({ likesCount: sql`GREATEST(0, ${demoPosts.likesCount} - 1)` })
      .where(eq(demoPosts.id, postId))
      .returning({ likesCount: demoPosts.likesCount });
    return { ok: true, liked: false, likesCount: updated?.likesCount ?? 0 };
  }

  await db
    .insert(demoLikes)
    .values({ postId, guestToken })
    .onConflictDoNothing();

  const [updated] = await db
    .update(demoPosts)
    .set({ likesCount: sql`${demoPosts.likesCount} + 1` })
    .where(eq(demoPosts.id, postId))
    .returning({ likesCount: demoPosts.likesCount });

  return { ok: true, liked: true, likesCount: updated?.likesCount ?? 1 };
}

/** Batas foto publik di /demo agar storage R2 dan ukuran DB selalu terkendali. */
export const MAX_DEMO_POSTS = 60;

/** Hapus foto demo terlama jika jumlah melebihi MAX_DEMO_POSTS (DB + objek R2). */
export async function pruneOldDemoPosts(maxPosts = MAX_DEMO_POSTS): Promise<number> {
  const db = getDb();
  const stale = await db
    .select({ id: demoPosts.id, displayKey: demoPosts.displayKey, thumbKey: demoPosts.thumbKey })
    .from(demoPosts)
    .orderBy(desc(demoPosts.id))
    .offset(maxPosts)
    .limit(20);

  if (stale.length === 0) return 0;

  await db.delete(demoPosts).where(
    inArray(
      demoPosts.id,
      stale.map((r) => r.id),
    ),
  );

  await Promise.allSettled(
    stale.flatMap((r) => [deleteObject(r.displayKey), deleteObject(r.thumbKey)]),
  );

  return stale.length;
}
