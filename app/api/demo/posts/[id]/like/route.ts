import { NextResponse } from "next/server";
import { toggleDemoLike } from "@/lib/demo";
import { getOrCreateGuestToken } from "@/lib/guest";

const ULID_PATTERN = /^[0-9A-HJKMNP-TV-Z]{26}$/;

export async function POST(_request: Request, ctx: RouteContext<"/api/demo/posts/[id]/like">) {
  const { id } = await ctx.params;
  if (!ULID_PATTERN.test(id)) {
    return NextResponse.json({ error: "not_found", message: "Postingan tidak ditemukan." }, { status: 404 });
  }

  const guestToken = await getOrCreateGuestToken();
  const result = await toggleDemoLike(id, guestToken);
  if (!result.ok) {
    return NextResponse.json({ error: "not_found", message: "Postingan tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({ liked: result.liked, likesCount: result.likesCount });
}
