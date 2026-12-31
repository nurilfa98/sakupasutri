// Saldo per bulan versi HP: satu bulan per baris (kekayaan bersih dan selisihnya
// dari bulan sebelumnya, ditambah nominal dan selisih suami, istri, dan bersama). Tabel lebarnya (history-table.tsx) dipakai di desktop.

import { Money } from "@/components/money";
import { Delta } from "@/features/balances/components/delta";
import { monthName } from "@/lib/periods";
import { OWNERSHIP_LABELS } from "@/features/assets/constants";
import { ownerAmount, ownerChange, rowOwners, type HistoryRow } from "./history-rows";

export function HistoryList({ rows }: { rows: HistoryRow[] }) {
  const owners = rowOwners(rows);
  return (
    <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
      {rows.map((row) => {
        const { period, before } = row;
        return (
          <li key={period.period} className="flex flex-col gap-2 px-4 py-3">
            <div className="flex min-h-10 items-center gap-3">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{monthName(period.period)}</span>
                <span className="block text-xs text-muted-foreground">Kekayaan bersih</span>
              </span>
              <span className="flex shrink-0 flex-col items-end">
                <Money value={period.net} className="text-sm font-bold" />
                {before && <Delta value={period.net - before.net} className="text-xs" />}
              </span>
            </div>
            {/* Suami, istri & bersama: nominal dan selisih dari bulan lalu; "-" bila orang itu belum mengisi saldo. */}
            {owners.length > 0 && (
              <dl className="flex flex-col gap-2 border-t pt-2">
                {owners.map((owner) => {
                  const amount = ownerAmount(period, owner);
                  const change = ownerChange(row, owner);
                  return (
                    <div key={owner} className="flex items-start justify-between gap-3">
                      <dt className="text-sm text-muted-foreground">{OWNERSHIP_LABELS[owner]}</dt>
                      <dd className="flex flex-col items-end">
                        {amount === null ? (
                          <span className="text-sm text-muted-foreground">-</span>
                        ) : (
                          <Money value={amount} className="text-sm font-semibold" />
                        )}
                        {change !== null && <Delta value={change} className="text-xs" />}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            )}
          </li>
        );
      })}
    </ul>
  );
}
