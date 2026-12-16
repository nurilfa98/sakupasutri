// Bagian "Saldo per bulan" di halaman Aset: judul, pilihan tahun di kanan (pola yang
// sama dengan pilihan tahun Catatan di Titipan, lihat <YearMenu>), lalu daftar (HP) atau tabel
// (desktop). Bawaannya tahun berjalan; bila belum ada catatannya, tahun terakhir
// yang ada datanya. Data semua tahun sudah dimuat, jadi mengganti tahun langsung
// tersaring di browser.

"use client";

import { useMemo, useState } from "react";
import { YearMenu } from "@/components/year-menu";
import type { PeriodSummary } from "@/features/balances/queries";
import { HistoryList } from "./history-list";
import { buildHistoryRows } from "./history-rows";
import { HistoryTable } from "./history-table";

export function HistorySection({ periods, currentYear }: { periods: PeriodSummary[]; currentYear: string }) {
  const years = useMemo(
    () => [...new Set(periods.map(({ period }) => period.slice(0, 4)))].sort().reverse(),
    [periods],
  );
  const [year, setYear] = useState(() => (years.includes(currentYear) ? currentYear : years[0]));
  const rows = useMemo(() => buildHistoryRows(periods, year), [periods, year]);

  return (
    <section className="flex min-w-0 flex-col gap-2">
      <div className="flex min-h-9 items-center justify-between gap-3 px-1">
        <h2 className="font-bold">Saldo per bulan</h2>
        <YearMenu
          value={year}
          options={years.map((item) => ({ value: item, label: item }))}
          onChange={setYear}
          label="Pilih tahun saldo"
        />
      </div>
      {/* HP: daftar ringkas, supaya halaman tidak melebar dan tidak perlu digeser. */}
      <div className="md:hidden">
        <HistoryList rows={rows} />
      </div>
      <div className="hidden md:block">
        <HistoryTable rows={rows} />
      </div>
    </section>
  );
}
