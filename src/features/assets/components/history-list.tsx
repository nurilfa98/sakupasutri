// Saldo per bulan versi HP: satu bulan per baris (kekayaan bersih dan selisihnya
// dari bulan sebelumnya). Tabel lebarnya (history-table.tsx) dipakai di desktop.

import { Money } from "@/components/money";
import { Delta } from "@/features/balances/components/delta";
import { monthName } from "@/lib/periods";
import type { HistoryRow } from "./history-rows";

export function HistoryList({ rows }: { rows: HistoryRow[] }) {
  return (
    <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
      {rows.map(({ period, before }) => (
        <li key={period.period} className="flex min-h-16 items-center gap-3 px-4 py-3">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{monthName(period.period)}</span>
            <span className="block text-xs text-muted-foreground">Kekayaan bersih</span>
          </span>
          <span className="flex shrink-0 flex-col items-end">
            <Money value={period.net} className="text-sm font-bold" />
            {before && <Delta value={period.net - before.net} className="text-xs" />}
          </span>
        </li>
      ))}
    </ul>
  );
}
