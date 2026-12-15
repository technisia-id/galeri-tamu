"use client";

import { useState, useTransition } from "react";
import { updateEventSettings, type EventSettingsState } from "@/app/(dashboard)/events/photo-actions";
import { SLIDESHOW_INTERVAL_OPTIONS } from "@/lib/slideshow";
import { cn } from "@/lib/utils";

type Settings = EventSettingsState;

type Option<V> = { value: V; label: string };

type Props = { eventId: string; initial: Settings };

/** Pengaturan event; tiap ketukan langsung disimpan (optimistis, kembali jika gagal). */
export function EventSettings({ eventId, initial }: Props) {
  const [settings, setSettings] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save<K extends keyof Settings>(key: K, value: Settings[K]) {
    if (settings[key] === value) return;
    const previous = settings;
    setSettings({ ...settings, [key]: value });
    setError(null);
    startTransition(async () => {
      try {
        const res = await updateEventSettings(eventId, { [key]: value });
        if (res.ok) setSettings(res.settings);
        else {
          setSettings(previous);
          setError(res.message);
        }
      } catch {
        setSettings(previous);
        setError("Gagal menyimpan. Periksa koneksi lalu coba lagi.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <Setting
        label="Upload tamu"
        hint="Tutup upload setelah acara selesai agar link tidak disalahgunakan."
        value={settings.uploadOpen}
        options={[
          { value: true, label: "Dibuka" },
          { value: false, label: "Ditutup" },
        ]}
        disabled={pending}
        onChange={(v) => save("uploadOpen", v)}
      />
      <Setting
        label="Moderasi"
        hint={
          settings.moderationMode === "auto"
            ? "Foto langsung tampil di slideshow dan album."
            : "Foto tampil setelah Anda setujui di halaman foto."
        }
        value={settings.moderationMode}
        options={[
          { value: "auto", label: "Otomatis" },
          { value: "manual", label: "Manual" },
        ]}
        disabled={pending}
        onChange={(v) => save("moderationMode", v)}
      />
      <Setting
        label="Album untuk tamu"
        hint="Tamu bisa melihat dan mengunduh foto yang sudah tampil."
        value={settings.albumEnabled}
        options={[
          { value: true, label: "Aktif" },
          { value: false, label: "Nonaktif" },
        ]}
        disabled={pending}
        onChange={(v) => save("albumEnabled", v)}
      />
      <Setting
        label="Durasi tiap foto"
        hint="Lama satu foto tampil di slideshow sebelum berganti."
        value={String(settings.slideshowIntervalSeconds)}
        options={SLIDESHOW_INTERVAL_OPTIONS.map((s) => ({ value: String(s), label: `${s} dtk` }))}
        disabled={pending}
        onChange={(v) => save("slideshowIntervalSeconds", Number(v))}
      />
      <Setting
        label="Nama pengirim di slideshow"
        hint="Tampilkan nama tamu (jika diisi) di bawah foto."
        value={settings.slideshowShowGuestName}
        options={[
          { value: true, label: "Tampilkan" },
          { value: false, label: "Sembunyikan" },
        ]}
        disabled={pending}
        onChange={(v) => save("slideshowShowGuestName", v)}
      />
      <p role="status" aria-live="polite" className="text-sm text-destructive empty:hidden">
        {error}
      </p>
    </div>
  );
}

function Setting<V extends string | boolean>({
  label,
  hint,
  value,
  options,
  disabled,
  onChange,
}: {
  label: string;
  hint: string;
  value: V;
  options: Option<V>[];
  disabled: boolean;
  onChange: (value: V) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
      <div
        className={cn(
          "grid shrink-0 gap-1 rounded-xl bg-muted p-1",
          options.length > 2 ? "grid-cols-4 sm:w-72" : "grid-cols-2 sm:w-56",
        )}
      >
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={option.value === value}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "h-10 rounded-lg px-2 text-sm font-medium transition-colors disabled:opacity-70",
              option.value === value ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
