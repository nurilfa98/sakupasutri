// Bagian "Saldo per bulan" di halaman Aset: satu kartu lipat per tahun (terbaru di atas).
// Tahun berjalan terbuka; bila belum ada catatannya, tahun terakhir yang ada datanya.
// Kepala kartu memuat kekayaan bersih akhir tahun dan perubahannya, jadi
// perkembangan antar tahun terlihat tanpa membuka kartu. Di dalamnya daftar (HP) atau
// tabel (desktop). Data semua tahun sudah dimuat, jadi membuka kartu tidak memanggil server.

"use client";

import { useMemo } from "react";
import { CollapsibleSection } from "@/components/collapsible-section";
import { Money } from "@/components/money";
import type { PeriodSummary } from "@/features/balances/queries";
import { cn } from "@/lib/utils";
import { buildYearReports, type YearReport } from "../report";
import { HistoryList } from "./history-list";
import { buildHistoryRows } from "./history-rows";
import { HistoryTable } from "./history-table";

export function HistorySection({ periods, currentYear }: { periods: PeriodSummary[]; currentYear: string }) {
  const reports = useMemo(() => buildYearReports(periods), [periods]);
  const openYear = reports.some(({ year }) => year === currentYear) ? currentYear : reports[0]?.year;

  return (
    <section className="flex min-w-0 flex-col gap-2">
      <h2 className="px-1 font-bold">Saldo per bulan</h2>
      {reports.map((report) => (
        <YearSection key={report.year} report={report} periods={periods} defaultOpen={report.year === openYear} />
      ))}
    </section>
  );
}

function YearSection({
  report,
  periods,
  defaultOpen,
}: {
  report: YearReport;
  periods: PeriodSummary[];
  defaultOpen: boolean;
}) {
  const rows = useMemo(() => buildHistoryRows(periods, report.year), [periods, report.year]);
  return (
    <CollapsibleSection title={report.year} meta={<YearMeta report={report} />} defaultOpen={defaultOpen}>
      {/* HP: daftar ringkas, supaya halaman tidak melebar dan tidak perlu digeser. */}
      <div className="md:hidden">
        <HistoryList rows={rows} />
      </div>
      <div className="hidden md:block">
        <HistoryTable rows={rows} />
      </div>
    </CollapsibleSection>
  );
}

// Ringkas (Rp3,1 jt) karena kepala kartu sempit di HP. Tahun pertama belum punya pembanding.
function YearMeta({ report }: { report: YearReport }) {
  const change = report.netChange;
  return (
    <span className="flex items-center gap-2">
      <Money value={report.net} compact className="text-sm font-semibold text-foreground" />
      {change !== null &&
        (change === 0 ? (
          <span className="text-sm">Tetap</span>
        ) : (
          <Money
            value={change}
            compact
            signed
            className={cn("text-sm font-semibold", change > 0 ? "text-gain" : "text-loss")}
          />
        ))}
    </span>
  );
}
