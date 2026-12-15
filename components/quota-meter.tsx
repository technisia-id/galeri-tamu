import type { QuotaSummary } from "@/lib/quota";
import { cn } from "@/lib/utils";

/** Bar kuota foto event untuk dashboard organizer (Server Component, tanpa JS). */
export function QuotaMeter({ quota, className }: { quota: QuotaSummary; className?: string }) {
  const percent = Math.round(quota.ratio * 100);
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span>
          <strong className="text-base">{quota.used.toLocaleString("id-ID")}</strong> /{" "}
          {quota.limit.toLocaleString("id-ID")} foto
        </span>
        <span
          className={cn(
            "text-muted-foreground",
            quota.level === "warning" && "font-medium text-amber-700 dark:text-amber-400",
            quota.level === "full" && "font-medium text-destructive",
          )}
        >
          {quota.level === "full" ? "Kuota penuh" : `Sisa ${quota.remaining.toLocaleString("id-ID")} foto`}
        </span>
      </div>
      <div
        className="h-2 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Kuota foto terpakai"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div
          className={cn(
            "h-full rounded-full bg-primary",
            quota.level === "warning" && "bg-amber-500",
            quota.level === "full" && "bg-destructive",
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
      {quota.level === "full" && (
        <p className="text-sm text-destructive">
          Tamu tidak bisa mengirim foto lagi. Naikkan paket untuk menambah kuota; tamu bisa langsung upload
          lagi setelah pembayaran diterima.
        </p>
      )}
      {quota.level === "warning" && (
        <p className="text-sm text-amber-700 dark:text-amber-400">
          Kuota hampir habis. Naikkan paket sebelum acara agar tamu tidak tertolak.
        </p>
      )}
    </div>
  );
}
