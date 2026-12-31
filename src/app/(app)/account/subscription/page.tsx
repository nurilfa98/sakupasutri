// Halaman /account/subscription: masa aktif, minta perpanjangan, unduh data.
// Tetap bisa dibuka setelah masa aktif habis.

import { DownloadIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ActionRow } from "@/components/action-row";
import { PageHeader } from "@/components/layout/page-header";
import { ToneBadge } from "@/components/tone-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ListSkeleton } from "@/components/page-skeletons";
import { requireHousehold } from "@/features/households/access";
import { RenewalButton } from "@/features/subscriptions/components/renewal-button";
import { PLAN_LABELS } from "@/features/subscriptions/labels";
import { getSubscriptionDetail } from "@/features/subscriptions/queries";
import { formatDateOnly, formatDateTime } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Langganan",
};

export default function SubscriptionPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <PageHeader title="Langganan" backHref="/account" />
      <Suspense fallback={<ListSkeleton rows={3} />}>
        <SubscriptionContent />
      </Suspense>
    </div>
  );
}

async function SubscriptionContent() {
  const { household } = await requireHousehold();
  const { plan, history, renewalRequestedAt } = (await getSubscriptionDetail(household.id))!;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-3">
            {PLAN_LABELS[plan.kind]}
            <ToneBadge tone={plan.isReadOnly ? "danger" : "success"}>{plan.isReadOnly ? "Habis" : "Aktif"}</ToneBadge>
          </CardTitle>
          <CardDescription>
            Satu langganan untuk suami dan istri. Keluarga yang memantau dana titipan tidak perlu membayar.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div>
            <p className="text-2xl font-extrabold">{formatDateOnly(plan.endsOn)}</p>
            <p className="text-sm text-muted-foreground">
              {plan.isReadOnly
                ? "Sudah berakhir. Data tetap tersimpan, bisa dilihat dan diunduh, tetapi tidak bisa diubah."
                : `Hari terakhir, ${plan.daysLeft} hari lagi. Setelah itu data tetap bisa dilihat dan diunduh.`}
            </p>
          </div>
          {renewalRequestedAt && (
            <p className="rounded-xl bg-muted px-4 py-3 text-sm">
              Perpanjangan diminta {formatDateTime(renewalRequestedAt)}. Cara pembayarannya dikirim ke email Anda.
            </p>
          )}
          {!renewalRequestedAt && (
            <div>
              <RenewalButton />
            </div>
          )}
        </CardContent>
      </Card>

      {history.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Riwayat langganan</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {history.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                  {formatDateOnly(item.startsOn)} – {formatDateOnly(item.endsOn)}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Unduh data</CardTitle>
          <CardDescription>File Excel (.xlsx) berisi tabel yang siap dibaca.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <ActionRow title="Aset & saldo" description="Saldo setiap aset per bulan dan kekayaan bersih">
            <DownloadButton href="/api/exports/assets" label="Unduh aset & saldo" />
          </ActionRow>
          <ActionRow title="Dana titipan" description="Semua uang masuk, uang keluar, pinjaman, dan cicilan">
            <DownloadButton href="/api/exports/funds" label="Unduh dana titipan" />
          </ActionRow>
        </CardContent>
      </Card>
    </>
  );
}

// <a> biasa, bukan <Link>: tujuannya file, bukan halaman.
function DownloadButton({ href, label }: { href: string; label: string }) {
  return (
    <Button variant="outline" nativeButton={false} render={<a href={href} download aria-label={label} />}>
      <DownloadIcon />
      Unduh
    </Button>
  );
}
