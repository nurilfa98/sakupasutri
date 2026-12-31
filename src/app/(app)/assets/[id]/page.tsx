// Halaman /assets/[id]: riwayat saldo satu aset, ubah data, tutup/hapus.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Money } from "@/components/money";
import { ToneBadge } from "@/components/tone-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageSkeleton } from "@/components/page-skeletons";
import { AssetActions } from "@/features/assets/components/asset-actions";
import { AssetForm } from "@/features/assets/components/asset-form";
import { ASSET_KIND_LABELS, canManageAsset, manageableOwnerships, OWNERSHIP_LABELS } from "@/features/assets/constants";
import { getAsset, listAssetHistory } from "@/features/assets/queries";
import { Delta } from "@/features/balances/components/delta";
import { requireHousehold } from "@/features/households/access";
import { formatPeriod } from "@/lib/periods";

export const metadata: Metadata = {
  title: "Detail aset",
};

export default function AssetPage({ params }: PageProps<"/assets/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <Suspense fallback={<PageSkeleton back />}>
        {params.then(({ id }) => (
          <AssetContent id={id} />
        ))}
      </Suspense>
    </div>
  );
}

async function AssetContent({ id }: { id: string }) {
  const { household } = await requireHousehold();
  const asset = await getAsset(household.id, id);
  if (!asset) notFound();
  const history = await listAssetHistory(asset.id);
  // Aset pasangan hanya bisa dilihat.
  const editable = canManageAsset(household.spouse, asset.ownership);

  return (
    <>
      <PageHeader
        title={asset.name}
        description={`${ASSET_KIND_LABELS[asset.kind]} · ${OWNERSHIP_LABELS[asset.ownership]}`}
        backHref="/assets"
        action={!asset.isActive && <ToneBadge tone="pending">Ditutup</ToneBadge>}
      />
      <Card>
        <CardHeader>
          <CardTitle>Riwayat saldo</CardTitle>
        </CardHeader>
        <CardContent>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada saldo yang dicatat.</p>
          ) : (
            <ul className="divide-y">
              {history.map(({ period, amount }, index) => (
                <li key={period} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <span className="text-sm text-muted-foreground">{formatPeriod(period)}</span>
                  <span className="flex flex-col items-end">
                    <Money value={amount} className="text-sm font-bold" />
                    {history[index + 1] && <Delta value={amount - history[index + 1].amount} className="text-xs" />}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      {editable ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Ubah data</CardTitle>
            </CardHeader>
            <CardContent>
              <AssetForm
                asset={asset}
                defaultOwnership={asset.ownership}
                ownerships={manageableOwnerships(household.spouse)}
              />
            </CardContent>
          </Card>
          <Card>
            <CardContent>
              <AssetActions
                asset={{ id: asset.id, name: asset.name, isActive: asset.isActive }}
                hasHistory={history.length > 0}
              />
            </CardContent>
          </Card>
        </>
      ) : (
        <p className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
          Aset ini milik {OWNERSHIP_LABELS[asset.ownership].toLowerCase()}. Hanya pemiliknya yang bisa mengubah atau
          menutupnya.
        </p>
      )}
    </>
  );
}
