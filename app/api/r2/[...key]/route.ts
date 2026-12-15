import { NextResponse } from "next/server";
import { getObjectStream, isR2Configured } from "@/lib/r2";
import { isPublicMediaKey } from "@/lib/upload-rules";

// GET /api/r2/[...key]
// Proxy sementara ke Cloudflare R2 (via endpoint S3 *.r2.cloudflarestorage.com) untuk
// development / demo lokal saat domain publik `*.r2.dev` diblokir ISP Indonesia dan
// belum ada Custom Domain R2. Aktifkan dengan R2_PUBLIC_URL="/api/r2".
// Di produksi, tetap disarankan memakai Custom Domain R2 agar gambar dimuat lewat CDN.

const IMMUTABLE_CACHE = "public, max-age=31536000, immutable";

export async function GET(request: Request, ctx: RouteContext<"/api/r2/[...key]">) {
  const { key: segments } = await ctx.params;
  const objectKey = segments.join("/");
  if (!isPublicMediaKey(objectKey)) {
    return new NextResponse("Not found", { status: 404 });
  }
  if (!isR2Configured()) {
    return new NextResponse("Storage not configured", { status: 503 });
  }

  let obj;
  try {
    obj = await getObjectStream(objectKey);
  } catch {
    return new NextResponse("Storage unavailable", { status: 502 });
  }
  if (!obj) {
    return new NextResponse("Not found", { status: 404 });
  }

  const ifNoneMatch = request.headers.get("if-none-match");
  if (obj.etag && ifNoneMatch && ifNoneMatch === obj.etag) {
    await obj.body.cancel().catch(() => {});
    return new NextResponse(null, {
      status: 304,
      headers: {
        ETag: obj.etag,
        "Cache-Control": IMMUTABLE_CACHE,
      },
    });
  }

  const headers = new Headers({
    "Content-Type": obj.contentType,
    "Cache-Control": IMMUTABLE_CACHE,
    "X-Content-Type-Options": "nosniff",
  });
  if (obj.contentLength !== undefined) headers.set("Content-Length", String(obj.contentLength));
  if (obj.etag) headers.set("ETag", obj.etag);

  return new NextResponse(obj.body, { status: 200, headers });
}
