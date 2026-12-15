"use client";

import { Check, EyeOff, ImageOff, LoaderCircle, RefreshCw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { deletePhotoAction, loadPhotos, moderatePhotosAction } from "@/app/(dashboard)/events/photo-actions";
import { Lightbox } from "@/components/lightbox";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  BULK_ACTION_MAX,
  ORGANIZER_TABS,
  STATUS_LABELS,
  TAB_LABELS,
  TAB_STATUSES,
  type ModerationAction,
  type OrganizerPhoto,
  type OrganizerTab,
  type Page,
  type StatusCounts,
} from "@/lib/gallery";
import { useInfiniteList } from "@/lib/use-infinite-list";
import { cn } from "@/lib/utils";

type Props = {
  eventId: string;
  tab: OrganizerTab;
  initialPage: Page<OrganizerPhoto>;
  initialCounts: StatusCounts;
};

type Notice = { text: string; error: boolean };

const NETWORK_ERROR = "Gagal menyimpan. Periksa koneksi lalu coba lagi.";

const EMPTY_TEXT: Record<OrganizerTab, string> = {
  all: "Belum ada foto dari tamu.",
  pending: "Tidak ada foto yang menunggu persetujuan.",
  hidden: "Tidak ada foto yang disembunyikan.",
};

function tabCount(tab: OrganizerTab, counts: StatusCounts): number {
  return TAB_STATUSES[tab].reduce((sum, status) => sum + counts[status], 0);
}

/**
 * Album + moderasi organizer. Dirancang untuk HP saat acara: tombol besar, tab Menunggu
 * punya tombol setujui/sembunyikan langsung di bawah foto, lightbox bisa digeser.
 */
export function PhotoManager({ eventId, tab, initialPage, initialCounts }: Props) {
  const [counts, setCounts] = useState(initialCounts);
  const { items, setItems, hasMore, loading, error, loadMore, reset, setSentinel } = useInfiniteList(
    initialPage,
    async (cursor) => {
      const res = await loadPhotos({ eventId, tab, cursor });
      if (!res.ok) throw new Error(res.message);
      return res.page;
    },
  );

  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());
  const [selecting, setSelecting] = useState(false);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  // Konfirmasi hapus kedaluwarsa jika tidak diketuk lagi.
  useEffect(() => {
    if (!confirmDeleteId) return;
    const timer = setTimeout(() => setConfirmDeleteId(null), 4000);
    return () => clearTimeout(timer);
  }, [confirmDeleteId]);

  // Foto yang dibuka bisa hilang dari daftar (disetujui di tab Menunggu): tetap di posisi
  // yang sama sehingga foto berikutnya otomatis tampil.
  const lightboxIndex = openIndex !== null && items.length > 0 ? Math.min(openIndex, items.length - 1) : null;

  function setBusy(ids: string[], busy: boolean) {
    setBusyIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (busy) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }

  async function moderate(ids: string[], action: ModerationAction) {
    if (ids.length === 0) return;
    setBusy(ids, true);
    try {
      const res = await moderatePhotosAction({ eventId, action, photoIds: ids });
      if (!res.ok) {
        setNotice({ text: res.message, error: true });
        return;
      }
      const newStatus = action === "approve" ? "approved" : "hidden";
      const changed = new Set(res.changedIds);
      const staysInTab = TAB_STATUSES[tab].includes(newStatus);
      setItems((prev) =>
        staysInTab
          ? prev.map((p) => (changed.has(p.id) ? { ...p, status: newStatus } : p))
          : prev.filter((p) => !changed.has(p.id)),
      );
      setCounts(res.counts);
      if (ids.length > 1) {
        const verb = action === "approve" ? "disetujui" : "disembunyikan";
        setNotice({ text: `${res.changedIds.length} foto ${verb}.`, error: false });
        setSelected(new Set());
        setSelecting(false);
      }
    } catch {
      setNotice({ text: NETWORK_ERROR, error: true });
    } finally {
      setBusy(ids, false);
    }
  }

  async function remove(id: string) {
    // Ketukan pertama minta konfirmasi, ketukan kedua menghapus.
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      return;
    }
    setConfirmDeleteId(null);
    setBusy([id], true);
    try {
      const res = await deletePhotoAction({ eventId, photoId: id });
      if (!res.ok) {
        setNotice({ text: res.message, error: true });
        return;
      }
      setItems((prev) => prev.filter((p) => p.id !== id));
      setCounts(res.counts);
      setNotice({ text: "Foto dihapus.", error: false });
    } catch {
      setNotice({ text: NETWORK_ERROR, error: true });
    } finally {
      setBusy([id], false);
    }
  }

  async function refreshList() {
    setRefreshing(true);
    try {
      const res = await loadPhotos({ eventId, tab, cursor: null });
      if (!res.ok) {
        setNotice({ text: res.message, error: true });
        return;
      }
      reset(res.page);
      if (res.counts) setCounts(res.counts);
      setSelected(new Set());
      setOpenIndex(null);
    } catch {
      setNotice({ text: "Gagal memuat foto. Periksa koneksi.", error: true });
    } finally {
      setRefreshing(false);
    }
  }

  function toggleSelected(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else if (next.size < BULK_ACTION_MAX) next.add(id);
      return next;
    });
  }

  function selectAllLoaded() {
    setSelected(new Set(items.slice(0, BULK_ACTION_MAX).map((p) => p.id)));
    if (items.length > BULK_ACTION_MAX) {
      setNotice({ text: `Maksimal ${BULK_ACTION_MAX} foto sekali proses.`, error: false });
    }
  }

  const selectedIds = [...selected];
  const bulkBusy = selectedIds.some((id) => busyIds.has(id));

  return (
    <div className={cn("flex flex-col gap-4", selecting && "pb-28")}>
      <nav aria-label="Filter foto" className="flex gap-1 overflow-x-auto rounded-xl bg-muted p-1">
        {ORGANIZER_TABS.map((t) => (
          <Link
            key={t}
            href={`/events/${eventId}/photos?tab=${t}`}
            aria-current={t === tab ? "page" : undefined}
            className={cn(
              "flex h-11 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium whitespace-nowrap",
              t === tab ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {TAB_LABELS[t]}
            <span
              className={cn(
                "rounded-full px-1.5 text-xs tabular-nums",
                t === "pending" && counts.pending > 0 ? "bg-amber-500 text-white" : "bg-foreground/10",
              )}
            >
              {tabCount(t, counts).toLocaleString("id-ID")}
            </span>
          </Link>
        ))}
      </nav>

      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" size="lg" className="h-10" onClick={refreshList} disabled={refreshing}>
          <RefreshCw className={cn(refreshing && "animate-spin")} aria-hidden />
          Perbarui
        </Button>
        {items.length > 0 && (
          <Button
            variant={selecting ? "secondary" : "outline"}
            size="lg"
            className="h-10"
            onClick={() => {
              setSelecting((v) => !v);
              setSelected(new Set());
            }}
          >
            {selecting ? "Batal pilih" : "Pilih banyak"}
          </Button>
        )}
      </div>

      {items.length === 0 && !hasMore ? (
        <p className="rounded-xl border border-dashed px-4 py-12 text-center text-sm text-muted-foreground">
          {EMPTY_TEXT[tab]}
        </p>
      ) : (
        <ul
          className={cn(
            "grid",
            tab === "pending" && !selecting
              ? "grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4"
              : "grid-cols-3 gap-1.5 sm:grid-cols-4 md:grid-cols-5",
          )}
        >
          {items.map((photo, index) => {
            const busy = busyIds.has(photo.id);
            const isSelected = selected.has(photo.id);
            return (
              <li key={photo.id} className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => (selecting ? toggleSelected(photo.id) : setOpenIndex(index))}
                  aria-pressed={selecting ? isSelected : undefined}
                  aria-label={`${selecting ? "Pilih" : "Buka"} foto${photo.guestName ? ` dari ${photo.guestName}` : ""}, ${STATUS_LABELS[photo.status]}`}
                  className="relative block aspect-square w-full overflow-hidden rounded-lg bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {photo.thumbUrl ? (
                    // Thumbnail 400px dari CDN R2.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photo.thumbUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={cn("size-full object-cover", photo.status === "hidden" && "opacity-50")}
                    />
                  ) : (
                    <ImageOff className="absolute inset-0 m-auto size-6 text-muted-foreground" aria-hidden />
                  )}
                  {tab === "all" && photo.status !== "approved" && (
                    <span
                      className={cn(
                        "absolute top-1 left-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-white",
                        photo.status === "pending" ? "bg-amber-500" : "bg-black/70",
                      )}
                    >
                      {STATUS_LABELS[photo.status]}
                    </span>
                  )}
                  {selecting && (
                    <span
                      className={cn(
                        "absolute top-1.5 right-1.5 flex size-7 items-center justify-center rounded-full border-2 border-white",
                        isSelected ? "bg-primary text-primary-foreground" : "bg-black/25",
                      )}
                    >
                      {isSelected && <Check className="size-4" aria-hidden />}
                    </span>
                  )}
                  {isSelected && <span className="absolute inset-0 rounded-lg ring-4 ring-primary ring-inset" />}
                  {busy && (
                    <span className="absolute inset-0 flex items-center justify-center bg-background/60">
                      <LoaderCircle className="size-6 animate-spin" aria-hidden />
                    </span>
                  )}
                </button>

                {tab === "pending" && !selecting && (
                  <div className="grid grid-cols-[1fr_auto] gap-1.5">
                    <Button
                      size="lg"
                      className="h-11 bg-green-600 text-white hover:bg-green-700"
                      disabled={busy}
                      onClick={() => moderate([photo.id], "approve")}
                    >
                      <Check aria-hidden />
                      Setujui
                    </Button>
                    <Button
                      size="lg"
                      variant="outline"
                      className="h-11 w-11"
                      disabled={busy}
                      onClick={() => moderate([photo.id], "hide")}
                      aria-label="Sembunyikan"
                    >
                      <EyeOff aria-hidden />
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div ref={setSentinel} aria-hidden />
      {loading && <p className="py-4 text-center text-sm text-muted-foreground">Memuat foto…</p>}
      {error && (
        <Button variant="outline" size="lg" className="mx-auto h-11" onClick={loadMore}>
          Gagal memuat. Coba lagi
        </Button>
      )}

      {selecting && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
          <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center gap-2 px-4 py-3">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="text-sm font-medium tabular-nums">{selected.size} dipilih</span>
              <Button variant="ghost" size="sm" onClick={selectAllLoaded}>
                Pilih semua
              </Button>
            </div>
            <Button
              size="lg"
              className="h-11 bg-green-600 text-white hover:bg-green-700"
              disabled={selected.size === 0 || bulkBusy}
              onClick={() => moderate(selectedIds, "approve")}
            >
              <Check aria-hidden />
              Setujui
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-11"
              disabled={selected.size === 0 || bulkBusy}
              onClick={() => moderate(selectedIds, "hide")}
            >
              <EyeOff aria-hidden />
              Sembunyikan
            </Button>
          </div>
        </div>
      )}

      {lightboxIndex !== null && (
        <Lightbox
          photos={items}
          index={lightboxIndex}
          onIndexChange={setOpenIndex}
          onClose={() => setOpenIndex(null)}
          onNearEnd={hasMore ? loadMore : undefined}
          footer={(photo) => {
            const busy = busyIds.has(photo.id);
            const confirming = confirmDeleteId === photo.id;
            const base = buttonVariants({ size: "lg" });
            return (
              <div className="mx-auto flex max-w-md flex-col gap-2">
                <p className="text-center text-xs text-white/70">Status: {STATUS_LABELS[photo.status]}</p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    className={cn(base, "h-12 bg-green-600 text-white hover:bg-green-700")}
                    disabled={busy || photo.status === "approved"}
                    onClick={() => moderate([photo.id], "approve")}
                  >
                    <Check aria-hidden />
                    Setujui
                  </button>
                  <button
                    type="button"
                    className={cn(base, "h-12 bg-white/15 text-white hover:bg-white/25")}
                    disabled={busy || photo.status === "hidden"}
                    onClick={() => moderate([photo.id], "hide")}
                  >
                    <EyeOff aria-hidden />
                    Sembunyikan
                  </button>
                  <button
                    type="button"
                    className={cn(
                      base,
                      "h-12 text-white",
                      confirming ? "bg-red-600 hover:bg-red-700" : "bg-white/15 hover:bg-red-600/80",
                    )}
                    disabled={busy}
                    onClick={() => remove(photo.id)}
                  >
                    <Trash2 aria-hidden />
                    {confirming ? "Yakin?" : "Hapus"}
                  </button>
                </div>
              </div>
            );
          }}
        />
      )}

      <p
        role="status"
        aria-live="polite"
        className={cn(
          "pointer-events-none fixed inset-x-4 bottom-24 z-[60] mx-auto max-w-sm rounded-lg px-4 py-3 text-center text-sm shadow-lg transition-opacity",
          notice ? "opacity-100" : "opacity-0",
          notice?.error ? "bg-destructive text-white" : "bg-foreground text-background",
        )}
      >
        {notice?.text}
      </p>
    </div>
  );
}
