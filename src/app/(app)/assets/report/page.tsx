// Halaman /assets/report: perkembangan aset per tahun dan dana cair & tidak cair.
// Isinya sama dengan tab Ringkasan di file Excel aset.

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/page-skeletons";
import { LiquidityCard, YearCard } from "@/features/assets/components/report-sections";
import { buildLiquidity, buildYearReports } from "@/features/assets/report";
import { listPeriodSummaries } from "@/features/balances/queries";
import { listHouseholdPlacements } from "@/features/funds/queries";
import { requireHousehold } from "@/features/households/access";
import { formatPeriod } from "@/lib/periods";

export const metadata: Metadata = {
  title: "Perkembangan aset",
};

export default function AssetReportPage() {
  return (
    <Suspense fallback={<PageSkeleton back />}>
      <AssetReportContent />
    </Suspense>
  );
}

async function AssetReportContent() {
  const { household } = await requireHousehold();
  const [periods, placements] = await Promise.all([
    listPeriodSummaries(household.id),
    listHouseholdPlacements(household.id),
  ]);
  const latest = periods.at(-1);

  if (!latest) {
    return (
      <>
        <PageHeader title="Perkembangan aset" backHref="/assets" />
        <EmptyState
          title="Belum ada saldo yang dicatat"
          description="Perkembangan aset muncul setelah saldo bulan pertama dicatat."
          action={
            <Button nativeButton={false} render={<Link href="/balances" />}>
              Catat saldo
            </Button>
          }
        />
      </>
    );
  }

  const years = buildYearReports(periods);

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
      <PageHeader title="Perkembangan aset" description={formatPeriod(latest.period)} backHref="/assets" />
      <LiquidityCard report={buildLiquidity(latest, placements)} period={latest.period} />

      <section className="flex flex-col gap-2">
        <h2 className="px-1 font-bold">Per tahun</h2>
        <div className="grid items-start gap-3 md:grid-cols-2">
          {years.map((report) => (
            <YearCard key={report.year} report={report} />
          ))}
        </div>
      </section>
    </div>
  );
}
