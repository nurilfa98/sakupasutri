// Halaman /assets: daftar aset suami, istri, dan bersama dengan saldo terakhir,
// komposisi per jenis, dan tabel saldo per bulan.

import { ChevronRightIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Money } from "@/components/money";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TwoListsSkeleton } from "@/components/page-skeletons";
import { HistoryTable } from "@/features/assets/components/history-table";
import { ASSET_KIND_LABELS, OWNERSHIP_LABELS, OWNERSHIPS, type AssetKind } from "@/features/assets/constants";
import { listAssets, type AssetAccount } from "@/features/assets/queries";
import { Delta } from "@/features/balances/components/delta";
import { listPeriodSummaries } from "@/features/balances/queries";
import { CompositionBars } from "@/features/dashboard/components/composition-bars";
import { requireHousehold } from "@/features/households/access";
import { formatPeriod } from "@/lib/periods";

export const metadata: Metadata = {
  title: "Aset",
};

const HISTORY_MONTHS = 12;

export default function AssetsPage() {
  return (
    <>
      <PageHeader
        title="Aset"
        action={
          <Button nativeButton={false} render={<Link href="/assets/new" />}>
            <PlusIcon />
            Tambah aset
          </Button>
        }
      />
      <Suspense fallback={<TwoListsSkeleton />}>
        <AssetsContent />
      </Suspense>
    </>
  );
}

async function AssetsContent() {
  const { household } = await requireHousehold();
  const [assets, periods] = await Promise.all([listAssets(household.id), listPeriodSummaries(household.id)]);

  if (assets.length === 0) {
    return (
      <EmptyState
        title="Belum ada aset"
        description="Mulai dari rekening yang paling sering dipakai. Yang lain bisa menyusul."
        action={
          <Button nativeButton={false} render={<Link href="/assets/new" />}>
            Tambah aset pertama
          </Button>
        }
      />
    );
  }

  const latest = periods.at(-1);
  const previous = periods.at(-2);
  const amountIn = (period: typeof latest, id: string) =>
    period?.accounts.find((account) => account.accountId === id)?.amount;
  const active = assets.filter((asset) => asset.isActive);
  const closed = assets.filter((asset) => !asset.isActive);

  const byKind = new Map<AssetKind, number>();
  for (const { kind, amount } of latest?.accounts ?? []) byKind.set(kind, (byKind.get(kind) ?? 0) + amount);

  const row = (asset: AssetAccount) => {
    const amount = amountIn(latest, asset.id);
    const before = amountIn(previous, asset.id);
    return (
      <li key={asset.id}>
        <Link
          href={`/assets/${asset.id}`}
          className="flex min-h-16 items-center gap-3 px-4 py-3 outline-none hover:bg-brand-soft focus-visible:bg-brand-soft"
        >
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{asset.name}</span>
            <span className="block truncate text-sm text-muted-foreground">{ASSET_KIND_LABELS[asset.kind]}</span>
          </span>
          <span className="flex shrink-0 flex-col items-end">
            {amount === undefined ? (
              <span className="text-sm text-muted-foreground">Belum dicatat</span>
            ) : (
              <>
                <Money value={amount} className="font-bold" />
                {before !== undefined && <Delta value={amount - before} />}
              </>
            )}
          </span>
          <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      </li>
    );
  };

  return (
    <>
      {latest && <p className="-mt-3 text-sm text-muted-foreground">Saldo per 1 {formatPeriod(latest.period)}</p>}
      {/* Desktop: suami di kiri; istri, bersama, dan komposisi bertumpuk di kanan. */}
      <div className="gap-5 space-y-5 lg:columns-2">
        {OWNERSHIPS.map((ownership) => {
          const owned = active.filter((asset) => asset.ownership === ownership);
          if (owned.length === 0) return null;
          const total = owned.reduce((sum, asset) => sum + (amountIn(latest, asset.id) ?? 0), 0);
          return (
            <section key={ownership} className="flex break-inside-avoid flex-col gap-2">
              <div className="flex items-baseline justify-between px-1">
                <h2 className="font-bold">{OWNERSHIP_LABELS[ownership]}</h2>
                <Money value={total} className="text-sm font-semibold text-muted-foreground" />
              </div>
              <ul className="divide-y overflow-hidden rounded-2xl border bg-card">{owned.map(row)}</ul>
            </section>
          );
        })}
        {byKind.size > 0 && (
          <Card className="break-inside-avoid">
            <CardHeader>
              <CardTitle>Aset disimpan di mana</CardTitle>
            </CardHeader>
            <CardContent>
              <CompositionBars items={[...byKind].map(([kind, amount]) => ({ kind, amount }))} />
            </CardContent>
          </Card>
        )}
      </div>

      {periods.length > 0 && (
        <section className="flex min-w-0 flex-col gap-2">
          <h2 className="px-1 font-bold">Saldo per bulan</h2>
          <HistoryTable periods={periods.slice(-HISTORY_MONTHS).reverse()} />
        </section>
      )}

      {closed.length > 0 && (
        <details className="rounded-2xl border bg-card">
          <summary className="cursor-pointer px-4 py-3 font-semibold">
            Aset yang sudah ditutup ({closed.length})
          </summary>
          <ul className="divide-y border-t">{closed.map(row)}</ul>
        </details>
      )}
    </>
  );
}
