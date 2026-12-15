import { NextResponse, type NextRequest } from "next/server";
import { readGuestToken } from "@/lib/guest";
import { getGuestPhoto, markPhotoProcessing } from "@/lib/photos";
import { publishProcessImage } from "@/lib/qstash";
import { headObjectSize } from "@/lib/r2";
import { photoIdSchema } from "@/lib/validation";

// Dipanggil klien setelah PUT ke R2 berhasil. Idempoten: aman dipanggil ulang
// (retry klien saat sinyal putus) tanpa membuat job ganda.

function error(status: number, code: string, message: string) {
  return NextResponse.json({ error: code, message }, { status });
}

export async function POST(_request: NextRequest, ctx: RouteContext<"/api/photos/[id]/complete">) {
  const { id } = await ctx.params;
  const parsedId = photoIdSchema.safeParse(id);
  if (!parsedId.success) return error(404, "not_found", "Foto tidak ditemukan.");

  const guestToken = await readGuestToken();
  if (!guestToken) return error(401, "no_guest_token", "Sesi tamu tidak ditemukan. Muat ulang halaman.");

  // Difilter guest_token: tamu hanya bisa menyelesaikan fotonya sendiri.
  const photo = await getGuestPhoto(parsedId.data, guestToken);
  if (!photo) return error(404, "not_found", "Foto tidak ditemukan.");

  switch (photo.status) {
    case "uploading": {
      const size = await headObjectSize(photo.originalKey);
      if (size === null) return error(409, "not_uploaded", "File foto belum sampai di server. Coba kirim ulang.");
      await markPhotoProcessing(photo.id, size);
      await publishProcessImage(photo.id);
      return NextResponse.json({ status: "processing" });
    }
    case "processing":
      // Panggilan sebelumnya mungkin gagal setelah update status tapi sebelum publish.
      // Publish ulang aman: QStash menolak duplikat lewat deduplicationId.
      await publishProcessImage(photo.id);
      return NextResponse.json({ status: "processing" });
    case "failed":
      return error(409, "failed", "Foto gagal diproses.");
    default:
      return NextResponse.json({ status: photo.status });
  }
}
