"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ImagePlus,
  Link2,
  PartyPopper,
  QrCode,
  Trash2,
  TriangleAlert,
  Upload,
} from "lucide-react";
import type { EventFormState } from "@/app/(dashboard)/events/actions";
import { removeEventCover } from "@/app/(dashboard)/events/cover-actions";
import { DateTile, EventCoverBackdrop } from "@/components/dashboard/brand";
import { LoadingIcon } from "@/components/loading";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  prepareCoverImage,
  uploadPreparedCover,
  type CoverUploadStage,
  type PreparedCover,
} from "@/lib/cover-upload";
import { formatEventDate } from "@/lib/format";
import { getPlan } from "@/lib/plans";
import { SLUG_MAX, slugBaseFromName } from "@/lib/slug";
import { cn } from "@/lib/utils";

type Props = {
  mode: "create" | "edit";
  action: (prev: EventFormState, formData: FormData) => Promise<EventFormState>;
  cancelHref: string;
  defaultValues?: { name: string; eventDate: string; slug: string };
  /** Id event (mode edit) agar warna sampul pratinjau sama dengan di dashboard. */
  eventId?: string;
  /** URL banner acara saat ini (mode edit), jika sudah ada. */
  initialCoverUrl?: string | null;
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const INPUT = "h-11 bg-card pl-10 text-base sm:text-sm";

export function EventForm({ mode, action, cancelHref, defaultValues, eventId, initialCoverUrl = null }: Props) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [state, setState] = useState<EventFormState>({});
  const [name, setName] = useState(defaultValues?.name ?? "");
  const [eventDate, setEventDate] = useState(defaultValues?.eventDate ?? "");
  const [manualSlug, setManualSlug] = useState(defaultValues?.slug ?? "");
  // Di mode edit slug selalu manual; di mode buat, slug mengikuti nama sampai diketik sendiri.
  const [slugTouched, setSlugTouched] = useState(mode === "edit");

  // State banner foto
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preparedCover, setPreparedCover] = useState<PreparedCover | null>(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState<string | null>(null);
  const [removeExisting, setRemoveExisting] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [coverError, setCoverError] = useState<string | null>(null);

  // Jika mode create sudah berhasil membuat baris event tapi upload banner ke R2 gagal,
  // simpan ID-nya supaya klik ulang tidak membuat event duplikat.
  const [createdEventId, setCreatedEventId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [submitLabel, setSubmitLabel] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (localPreviewUrl) URL.revokeObjectURL(localPreviewUrl);
    };
  }, [localPreviewUrl]);

  const slug = slugTouched ? manualSlug : name.trim() ? slugBaseFromName(name) : "";
  const errors = state.fieldErrors ?? {};
  const slugChanged = mode === "edit" && defaultValues !== undefined && slug !== defaultValues.slug;
  const activePreviewUrl = localPreviewUrl ?? (removeExisting ? null : initialCoverUrl);

  function pickFile(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setCoverError("Pilih file gambar (JPG, PNG, atau WebP).");
      return;
    }
    setCoverError(null);
    setSelectedFile(file);
    setPreparedCover(null);
    setRemoveExisting(false);
    const url = URL.createObjectURL(file);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
  }

  function clearBanner() {
    setCoverError(null);
    setSelectedFile(null);
    setPreparedCover(null);
    setLocalPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    if (initialCoverUrl) setRemoveExisting(true);
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (busy) return;
    pickFile(e.dataTransfer.files?.[0]);
  }

  function formatUploadStage(stage: CoverUploadStage, progress: number): string {
    if (stage === "compressing") return "Mengecilkan banner…";
    if (stage === "uploading") {
      return progress > 0 ? `Mengunggah banner ${Math.round(progress * 100)}%…` : "Mengunggah banner…";
    }
    return "Menyimpan banner…";
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;

    const formData = new FormData(e.currentTarget);
    formData.set("deferRedirect", "true");

    setState({});
    setCoverError(null);
    setBusy(true);

    // 1. Jika ada file banner baru, kompres & validasi lebih dulu sebelum menyimpan ke DB.
    let prepared = preparedCover;
    if (selectedFile && !prepared) {
      setSubmitLabel("Mengecilkan banner…");
      try {
        prepared = await prepareCoverImage(selectedFile);
        setPreparedCover(prepared);
      } catch (err) {
        setCoverError(err instanceof Error ? err.message : "Foto banner tidak bisa diproses.");
        setBusy(false);
        setSubmitLabel(null);
        return;
      }
    }

    // 2. Buat atau perbarui metadata event (lewati bila create sudah sukses sebelumnya).
    let targetEventId = createdEventId ?? eventId;
    if (!createdEventId) {
      setSubmitLabel("Menyimpan…");
      try {
        const res = await action({}, formData);
        if (res.error || res.fieldErrors) {
          setState(res);
          setBusy(false);
          setSubmitLabel(null);
          return;
        }
        targetEventId = res.savedEventId ?? targetEventId;
        if (mode === "create" && res.savedEventId) {
          setCreatedEventId(res.savedEventId);
        }
      } catch {
        setState({ error: "Gagal menyimpan acara. Periksa koneksi lalu coba lagi." });
        setBusy(false);
        setSubmitLabel(null);
        return;
      }
    }

    if (!targetEventId) {
      setState({ error: "Gagal menyimpan acara. Coba lagi." });
      setBusy(false);
      setSubmitLabel(null);
      return;
    }

    // 3. Unggah banner baru langsung ke R2, atau hapus banner lama jika diminta.
    if (prepared) {
      let stage: CoverUploadStage = "uploading";
      setSubmitLabel(formatUploadStage(stage, 0));
      const uploaded = await uploadPreparedCover(targetEventId, prepared, {
        onStage: (next) => {
          stage = next;
          setSubmitLabel(formatUploadStage(next, 0));
        },
        onProgress: (p) => {
          if (stage === "uploading") setSubmitLabel(formatUploadStage("uploading", p));
        },
      });
      if (!uploaded.ok) {
        setCoverError(
          mode === "create"
            ? `Event sudah dibuat, tapi banner gagal diunggah: ${uploaded.message}`
            : `Perubahan acara tersimpan, tapi banner gagal diunggah: ${uploaded.message}`,
        );
        setBusy(false);
        setSubmitLabel(null);
        return;
      }
    } else if (removeExisting && mode === "edit") {
      setSubmitLabel("Menghapus banner…");
      try {
        const removed = await removeEventCover({ eventId: targetEventId });
        if (!removed.ok) {
          setCoverError(`Perubahan acara tersimpan, tapi gagal menghapus banner: ${removed.message}`);
          setBusy(false);
          setSubmitLabel(null);
          return;
        }
      } catch {
        setCoverError("Perubahan acara tersimpan, tapi gagal menghapus banner. Coba lagi.");
        setBusy(false);
        setSubmitLabel(null);
        return;
      }
    }

    router.push(`/events/${targetEventId}`);
    router.refresh();
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-6 rounded-3xl bg-card p-5 ring-1 ring-ink/10 sm:p-8"
        noValidate
      >
        {state.error && (
          <p role="alert" className="flex items-start gap-2 rounded-xl bg-destructive/10 px-3 py-2.5 text-sm text-destructive">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            {state.error}
          </p>
        )}

        <Field id="name" label="Nama acara" error={errors.name} hint="Tampil di halaman tamu dan slideshow.">
          <IconInput icon={PartyPopper}>
            <Input
              id="name"
              name="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              placeholder="Pernikahan Andi & Siti"
              required
              disabled={busy || Boolean(createdEventId)}
              autoFocus={mode === "create"}
              className={INPUT}
              aria-invalid={errors.name ? true : undefined}
              aria-describedby={errors.name ? "name-error" : "name-hint"}
            />
          </IconInput>
        </Field>

        <Field id="eventDate" label="Tanggal acara" error={errors.eventDate} hint="Masa simpan foto dihitung sejak tanggal ini.">
          <IconInput icon={CalendarDays}>
            <Input
              id="eventDate"
              name="eventDate"
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              required
              disabled={busy || Boolean(createdEventId)}
              className={INPUT}
              aria-invalid={errors.eventDate ? true : undefined}
              aria-describedby={errors.eventDate ? "eventDate-error" : "eventDate-hint"}
            />
          </IconInput>
        </Field>

        <Field
          id="slug"
          label="Alamat link"
          error={errors.slug}
          hint={
            mode === "edit"
              ? "Mengubah alamat membuat QR yang sudah dicetak tidak berlaku lagi."
              : "Dibuat otomatis dari nama. Jika sudah dipakai, akan ditambah angka."
          }
          warn={slugChanged}
        >
          <div className="flex h-11 items-center rounded-lg border border-input bg-card transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-aria-invalid:border-destructive">
            <Link2 className="ml-3 size-4 shrink-0 text-ink-soft" aria-hidden />
            <span className="pl-2 text-sm font-medium text-ink-soft">/e/</span>
            <Input
              id="slug"
              name="slug"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setManualSlug(e.target.value.toLowerCase());
              }}
              maxLength={SLUG_MAX}
              disabled={busy || Boolean(createdEventId)}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="andi-siti"
              className="h-full border-0 bg-transparent pl-0.5 text-base focus-visible:ring-0 sm:text-sm"
              aria-invalid={errors.slug ? true : undefined}
              aria-describedby={errors.slug ? "slug-error" : "slug-hint"}
            />
          </div>
        </Field>
        <input type="hidden" name="slugTouched" value={String(slugTouched)} />

        {/* Foto banner acara */}
        <Field
          id="cover"
          label="Banner foto acara (opsional)"
          error={coverError ?? undefined}
          hint="Tampil sebagai banner di halaman tamu, album, dan dashboard. Disarankan foto horizontal (16:9)."
        >
          <input
            ref={fileInputRef}
            id="cover"
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={(e) => {
              pickFile(e.target.files?.[0]);
              e.target.value = "";
            }}
            className="sr-only"
          />

          {activePreviewUrl ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                if (!busy) setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={cn(
                "relative overflow-hidden rounded-2xl bg-paper-deep ring-1 ring-ink/10 transition-all",
                dragging && "ring-2 ring-coral",
              )}
            >
              <div className="relative aspect-[16/9] w-full sm:aspect-[21/9]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={activePreviewUrl} alt="Pratinjau banner acara" className="size-full object-cover" />
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/45 via-transparent to-ink/10"
                />
                <div className="absolute right-3 bottom-3 flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() => fileInputRef.current?.click()}
                    className="h-9 rounded-full bg-paper/95 px-3.5 text-xs font-semibold text-ink shadow-sm hover:bg-white"
                  >
                    <ImagePlus className="size-3.5" aria-hidden />
                    Ganti foto
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={busy}
                    onClick={clearBanner}
                    className="h-9 rounded-full px-3 text-xs font-semibold shadow-sm"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                    Hapus
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div
              role="button"
              tabIndex={busy ? -1 : 0}
              onClick={() => !busy && fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (!busy && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (!busy) setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-ink/15 bg-paper/60 px-4 py-7 text-center transition-colors hover:border-coral hover:bg-coral/5 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                dragging && "border-coral bg-coral/10",
                busy && "pointer-events-none opacity-60",
              )}
            >
              <span className="grid size-11 place-items-center rounded-2xl bg-card text-coral shadow-xs ring-1 ring-ink/10">
                <Upload className="size-5" aria-hidden />
              </span>
              <span className="text-sm font-semibold text-ink">Pilih foto banner acara</span>
              <span className="text-xs text-ink-soft">Ketuk untuk pilih foto atau seret ke sini · JPG, PNG, WebP</span>
            </div>
          )}

          {createdEventId && (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
              <Link
                href={`/events/${createdEventId}`}
                className="font-semibold text-ink underline underline-offset-4 hover:text-coral"
              >
                Lanjut ke halaman acara tanpa banner →
              </Link>
            </div>
          )}
        </Field>

        <div className="flex flex-col-reverse gap-2 border-t border-ink/10 pt-6 sm:flex-row sm:justify-end">
          <Link
            href={createdEventId ? `/events/${createdEventId}` : cancelHref}
            className={buttonVariants({ variant: "ghost", size: "lg", className: "h-11 rounded-full px-5" })}
          >
            Batal
          </Link>
          <Button type="submit" size="lg" disabled={busy} className="h-11 rounded-full px-6">
            {busy && <LoadingIcon className="size-5" />}
            {busy
              ? (submitLabel ?? "Menyimpan…")
              : createdEventId
                ? "Coba unggah banner lagi"
                : mode === "create"
                  ? "Buat event"
                  : "Simpan perubahan"}
          </Button>
        </div>
      </form>

      <Preview
        mode={mode}
        name={name}
        eventDate={eventDate}
        slug={slug}
        eventId={eventId}
        coverUrl={activePreviewUrl}
      />
    </div>
  );
}

function Preview({
  mode,
  name,
  eventDate,
  slug,
  eventId,
  coverUrl,
}: {
  mode: Props["mode"];
  name: string;
  eventDate: string;
  slug: string;
  eventId?: string;
  coverUrl: string | null;
}) {
  const validDate = DATE_PATTERN.test(eventDate);
  const free = getPlan("free");
  return (
    <aside className="flex flex-col gap-4 lg:sticky lg:top-24" aria-label="Pratinjau event">
      <p className="text-xs font-bold tracking-widest text-ink-soft uppercase">Pratinjau</p>
      <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-ink/10">
        <div className={cn("relative transition-[height]", coverUrl ? "h-36" : "h-28")}>
          <EventCoverBackdrop eventId={eventId ?? "event-baru"} coverUrl={coverUrl} />
          {validDate && <DateTile date={eventDate} className="absolute -bottom-5 left-4 z-10" />}
        </div>
        <div className="flex flex-col gap-1 px-4 pt-8 pb-4">
          <p className={cn("truncate font-display text-lg font-semibold", !name.trim() && "text-ink-soft/60")}>
            {name.trim() || "Nama acara Anda"}
          </p>
          <p className="text-sm text-ink-soft">{validDate ? formatEventDate(eventDate) : "Tanggal belum dipilih"}</p>
          <p className="mt-2 truncate rounded-lg bg-paper px-2.5 py-1.5 font-mono text-xs text-ink-soft">
            …/e/<span className="font-semibold text-ink">{slug || "alamat-link"}</span>
          </p>
        </div>
      </div>
      {mode === "create" && (
        <div className="rounded-2xl bg-paper-deep/60 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <QrCode className="size-4" aria-hidden />
            Setelah event dibuat
          </p>
          <ol className="mt-2 flex list-decimal flex-col gap-1 pl-5 text-sm text-ink-soft">
            <li>Unduh QR code dan cetak untuk meja tamu.</li>
            <li>Coba upload 1–2 foto dari HP Anda.</li>
            <li>Buka slideshow di laptop yang tersambung ke layar.</li>
          </ol>
          <p className="mt-3 text-xs text-ink-soft">
            Event baru memakai paket {free.name} ({free.photoLimit.toLocaleString("id-ID")} foto). Bisa upgrade
            kapan saja.
          </p>
        </div>
      )}
    </aside>
  );
}

function IconInput({ icon: Icon, children }: { icon: typeof CalendarDays; children: React.ReactNode }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-soft" aria-hidden />
      {children}
    </div>
  );
}

function Field({
  id,
  label,
  error,
  hint,
  warn,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  /** Tampilkan hint sebagai peringatan (mis. slug diubah di mode edit). */
  warn?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-sm font-semibold">
        {label}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {error}
        </p>
      ) : (
        hint && (
          <p
            id={`${id}-hint`}
            className={cn("flex items-start gap-1.5 text-xs text-ink-soft", warn && "font-semibold text-[#a8650a]")}
          >
            {warn && <TriangleAlert className="mt-px size-3.5 shrink-0" aria-hidden />}
            {hint}
          </p>
        )
      )}
    </div>
  );
}
