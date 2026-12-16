// Halaman /assets: ringkasan total & komposisi, daftar aset suami, istri, dan bersama
// dengan saldo terakhir, dan (di tab lain) tabel saldo per bulan.

import { ChevronRightIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CollapsibleSection } from "@/components/collapsible-section";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Money } from "@/components/money";
import { Button } from "@/components/ui/button";
import { TwoListsSkeleton } from "@/components/page-skeletons";
import { AssetSummary } from "@/features/assets/components/asset-summary";
import { HistorySection } from "@/features/assets/components/history-section";
import { ASSET_KIND_LABELS, OWNERSHIP_LABELS, OWNERSHIPS, type AssetKind } from "@/features/assets/constants";
import { listAssets, type AssetAccount } from "@/features/assets/queries";
import { Delta } from "@/features/balances/components/delta";
import { listPeriodSummaries } from "@/features/balances/queries";
import { requireHousehold } from "@/features/households/access";
import { zonedDateString } from "@/lib/dates";
import { formatPeriod } from "@/lib/periods";

export const metadata: Metadata = {
  title: "Aset",
};

function AddAssetButton() {
  return (
    <Button nativeButton={false} render={<Link href="/assets/new" />}>
      <PlusIcon />
      Tambah aset
    </Button>
  );
}

export default function AssetsPage() {
  return (
    <Suspense
      fallback={
        <>
          <PageHeader title="Aset" action={<AddAssetButton />} />
          <TwoListsSkeleton />
        </>
      }
    >
      <AssetsContent />
    </Suspense>
  );
}

async function AssetsContent() {
  const { household } = await requireHousehold();
  const [assets, periods] = await Promise.all([listAssets(household.id), listPeriodSummaries(household.id)]);

  if (assets.length === 0) {
    return (
      <>
        <PageHeader title="Aset" action={<AddAssetButton />} />
        <EmptyState
          title="Belum ada aset"
          description="Mulai dari rekening yang paling sering dipakai. Yang lain bisa menyusul."
          action={
            <Button nativeButton={false} render={<Link href="/assets/new" />}>
              Tambah aset pertama
            </Button>
          }
        />
      </>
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
            <span className="block truncate text-sm font-semibold">{asset.name}</span>
            <span className="block truncate text-xs text-muted-foreground">{ASSET_KIND_LABELS[asset.kind]}</span>
          </span>
          <span className="flex shrink-0 flex-col items-end">
            {amount === undefined ? (
              <span className="text-xs text-muted-foreground">Belum dicatat</span>
            ) : (
              <>
                <Money value={amount} className="text-sm font-bold" />
                {before !== undefined && <Delta value={amount - before} className="text-xs" />}
              </>
            )}
          </span>
          <ChevronRightIcon className="size-5 shrink-0 text-muted-foreground" />
        </Link>
      </li>
    );
  };

  const assetList = (
    <>
      {/* Desktop: suami di kiri; istri dan bersama bertumpuk di kanan. */}
      <div className="gap-5 space-y-5 lg:columns-2">
        {OWNERSHIPS.map((ownership) => {
          const owned = active.filter((asset) => asset.ownership === ownership);
          if (owned.length === 0) return null;
          const total = owned.reduce((sum, asset) => sum + (amountIn(latest, asset.id) ?? 0), 0);
          // Titipan hanya dipegang suami atau istri; aset bersama tidak dikurangi.
          const entrusted = ownership === "JOINT" ? 0 : (latest?.entrustedBy[ownership] ?? 0);
          return (
            <section key={ownership} className="flex break-inside-avoid flex-col gap-2">
              <div className="flex items-baseline justify-between px-1">
                <h2 className="font-bold">{OWNERSHIP_LABELS[ownership]}</h2>
                <Money value={total} className="text-sm font-semibold text-muted-foreground" />
              </div>
              <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                {owned.map(row)}
                {entrusted > 0 && (
                  <>
                    <li className="flex items-center justify-between gap-3 bg-trust-soft/50 px-4 py-3 text-sm">
                      <span className="text-trust-soft-foreground">Dana titipan yang dipegang</span>
                      <Money value={-entrusted} className="font-semibold text-trust-soft-foreground" />
                    </li>
                    <li className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                      <span className="font-semibold">Aset bersih {OWNERSHIP_LABELS[ownership].toLowerCase()}</span>
                      <Money value={total - entrusted} className="font-bold" />
                    </li>
                  </>
                )}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );

  return (
    <>
      <PageHeader
        title="Aset"
        description={latest && `Saldo per 1 ${formatPeriod(latest.period)}`}
        action={<AddAssetButton />}
      />
      {latest && (
        <AssetSummary
          total={latest.assets}
          change={previous && latest.assets - previous.assets}
          entrusted={latest.entrusted}
          net={latest.net}
          items={[...byKind].map(([kind, amount]) => ({ kind, amount }))}
        />
      )}
      {assetList}
      {periods.length > 0 && <HistorySection periods={periods} currentYear={zonedDateString(new Date()).slice(0, 4)} />}
      {closed.length > 0 && (
        <CollapsibleSection title="Aset yang sudah ditutup" meta={`${closed.length} aset`}>
          <ul className="divide-y overflow-hidden rounded-2xl border bg-card">{closed.map(row)}</ul>
        </CollapsibleSection>
      )}
    </>
  );
}
