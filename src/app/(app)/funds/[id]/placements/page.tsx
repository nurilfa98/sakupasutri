// Halaman /funds/[id]/placements: di aset mana uang dana ini disimpan. Hanya untuk
// pengelola; keluarga besar tidak pernah melihatnya karena memuat nama aset.

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Money } from "@/components/money";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormSkeleton, PageSkeleton } from "@/components/page-skeletons";
import { OWNERSHIP_LABELS } from "@/features/assets/constants";
import { PlacementsForm } from "@/features/funds/components/placements-form";
import { summarizeFund } from "@/features/funds/ledger";
import { listPlacementTargets } from "@/features/funds/queries";
import { redirectIfReadOnly, requireFundManager } from "@/features/households/access";

export const metadata: Metadata = {
  title: "Disimpan di mana",
};

export default function PlacementsPage({ params }: PageProps<"/funds/[id]/placements">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <Suspense
        fallback={
          <PageSkeleton back>
            <FormSkeleton fields={3} />
          </PageSkeleton>
        }
      >
        {params.then(({ id }) => (
          <PlacementsContent id={id} />
        ))}
      </Suspense>
    </div>
  );
}

async function PlacementsContent({ id }: { id: string }) {
  const { fund, household } = await requireFundManager(id);
  redirectIfReadOnly(household);
  const [targets, summary] = await Promise.all([listPlacementTargets(fund), summarizeFund(fund.id)]);
  const placed = targets.reduce((sum, target) => sum + target.amount, 0);

  return (
    <>
      <PageHeader title="Disimpan di mana" description={fund.name} backHref={`/funds/${fund.id}`} />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between gap-3">
            Uang yang dipegang
            <Money value={summary.held} className="font-extrabold" />
          </CardTitle>
          <CardDescription>Pilih aset tempat uang ini disimpan. Sisanya dianggap di aset cair.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          {placed > summary.held && (
            <p className="rounded-xl bg-trust-soft px-4 py-3 text-sm text-trust-soft-foreground">
              Jumlah yang tercatat melebihi uang yang dipegang sekarang. Perbarui.
            </p>
          )}
          {targets.length === 0 ? (
            <EmptyState
              title="Belum ada aset yang bisa dipilih"
              description={`Hanya aset milik ${OWNERSHIP_LABELS[fund.holder].toLowerCase()} dan aset bersama yang bisa menyimpan dana ini.`}
              action={
                <Button nativeButton={false} render={<Link href="/assets/new" />}>
                  Tambah aset
                </Button>
              }
            />
          ) : (
            <PlacementsForm fundId={fund.id} held={summary.held} targets={targets} />
          )}
        </CardContent>
      </Card>
    </>
  );
}
