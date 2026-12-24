import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingState } from "@/components/loading";
import { PaymentWatcher } from "@/components/payment-watcher";
import { PayButton } from "@/components/plan-picker";
import { QuotaMeter } from "@/components/quota-meter";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DuitkuConfigError, getDuitkuConfig, type DuitkuConfig } from "@/lib/duitku";
import { getOwnedEvent } from "@/lib/events";
import { getPaymentForUser } from "@/lib/payments";
import { countQuotaPhotos } from "@/lib/photos";
import {
  formatRupiah,
  formatStorageDays,
  getPlan,
  PLAN_IDS,
  upgradePriceIdr,
  type PlanDefinition,
} from "@/lib/plans";
import { summarizeQuota } from "@/lib/quota";
import { requireUser } from "@/lib/session";
import { eventIdSchema, paymentIdSchema } from "@/lib/validation";

export const metadata: Metadata = { title: "Paket event" };

export default function EventPlanPage({ params, searchParams }: PageProps<"/events/[id]/plan">) {
  return (
    <Suspense fallback={<LoadingState label="Memuat paket…" />}>
      <EventPlan params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function safeConfig(): DuitkuConfig | null {
  try {
    return getDuitkuConfig();
  } catch (err) {
    if (err instanceof DuitkuConfigError) return null;
    throw err;
  }
}

function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function EventPlan({ params, searchParams }: PageProps<"/events/[id]/plan">) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const user = await requireUser();
  const parsedId = eventIdSchema.safeParse(id);
  if (!parsedId.success) notFound();

  const event = await getOwnedEvent(user.id, parsedId.data);
  if (!event) notFound();

  // `order` dari returnUrl; `merchantOrderId` ditambahkan Duitku saat redirect balik.
  // resultCode di URL sengaja diabaikan: status hanya dari DB (webhook).
  const orderParam = paymentIdSchema.safeParse(
    firstParam(query.order) ?? firstParam(query.merchantOrderId),
  );
  const [photoCount, watchedPayment] = await Promise.all([
    countQuotaPhotos(event.id),
    orderParam.success ? getPaymentForUser(user.id, orderParam.data) : null,
  ]);
  const payment = watchedPayment?.eventId === event.id ? watchedPayment : null;
  const quota = summarizeQuota({ photoCount, photoLimit: event.photoLimit });
  const current = getPlan(event.plan);
  const config = safeConfig();

  return (
    <div className="flex flex-col gap-6">
      <div className="min-w-0">
        <Link href={`/events/${event.id}`} className="text-sm text-muted-foreground hover:underline">
          ← {event.name}
        </Link>
        <h1 className="mt-2 flex flex-wrap items-center gap-2 text-2xl font-semibold">
          Paket event <Badge variant="secondary">{current.name}</Badge>
        </h1>
        <p className="text-sm text-muted-foreground">
          Bayar sekali per event, tanpa langganan. QRIS, e-wallet (OVO, DANA, ShopeePay), atau transfer virtual account.
        </p>
      </div>

      {payment && (
        <PaymentWatcher
          key={payment.id}
          orderId={payment.id}
          planName={getPlan(payment.plan).name}
          initialStatus={payment.status}
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle>Kuota foto</CardTitle>
        </CardHeader>
        <CardContent>
          <QuotaMeter quota={quota} />
        </CardContent>
      </Card>

      {!config && (
        <p className="rounded-lg border border-dashed px-4 py-3 text-sm text-muted-foreground">
          Pembayaran belum diaktifkan di server ini (env Duitku kosong atau salah).
        </p>
      )}
      {config && !config.isProduction && (
        <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
          <strong>Mode uji (sandbox).</strong> Tidak ada uang sungguhan; gunakan sandbox Duitku untuk simulasi pembayaran.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {PLAN_IDS.map((planId) => {
          const plan = getPlan(planId);
          const price = upgradePriceIdr(event.plan, planId);
          let action: React.ReactNode = null;
          if (planId === event.plan) {
            action = <p className="text-center text-sm font-medium">Paket saat ini</p>;
          } else if (price === null) {
            action = <p className="text-center text-sm text-muted-foreground">Sudah termasuk di paket Anda</p>;
          } else if (config && planId !== "free") {
            action = (
              <>
                {price !== plan.priceIdr && (
                  <p className="text-center text-xs text-muted-foreground">
                    Naik dari {current.name}: cukup bayar selisih
                  </p>
                )}
                <PayButton
                  eventId={event.id}
                  plan={planId}
                  label={`Bayar ${formatRupiah(price)}`}
                />
              </>
            );
          }
          return (
            <PlanCard key={planId} plan={plan} isCurrent={planId === event.plan}>
              {action}
            </PlanCard>
          );
        })}
      </div>

      <Link href="/payments" className="text-sm font-medium underline underline-offset-4">
        Riwayat pembayaran
      </Link>
    </div>
  );
}

function PlanCard({
  plan,
  isCurrent,
  children,
}: {
  plan: PlanDefinition;
  isCurrent: boolean;
  children: React.ReactNode;
}) {
  const features = [
    `${plan.photoLimit.toLocaleString("id-ID")} foto`,
    `Disimpan ${formatStorageDays(plan.storageDays)} setelah acara`,
    plan.watermark ? "Watermark di slideshow" : "Tanpa watermark",
    plan.zipDownload ? "Unduh semua foto (ZIP)" : "Tanpa unduh ZIP",
    ...(plan.premiumThemes ? ["Tema slideshow premium"] : []),
    ...(plan.customCover ? ["Cover halaman tamu custom"] : []),
  ];
  return (
    <Card className={isCurrent ? "ring-2 ring-primary" : undefined}>
      <CardHeader>
        <CardTitle>{plan.name}</CardTitle>
        <CardDescription className="text-lg font-semibold text-foreground">
          {plan.priceIdr === 0 ? "Gratis" : formatRupiah(plan.priceIdr)}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
          {features.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
        {children}
      </CardContent>
    </Card>
  );
}
