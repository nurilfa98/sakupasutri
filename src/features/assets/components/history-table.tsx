// Tabel saldo per akun per bulan, ditutup baris total, titipan, dan kekayaan
// bersih (bentuk yang sama dengan lembar Excel bulanan). Bisa digeser ke samping;
// kolom nama tetap terlihat.

import { Money } from "@/components/money";
import { OWNERSHIP_LABELS } from "@/features/assets/constants";
import type { PeriodSummary } from "@/features/balances/queries";
import { formatPeriod, shortMonth } from "@/lib/periods";
import { cn } from "@/lib/utils";

const cell = "px-3 py-2.5 text-right whitespace-nowrap";
const nameCell = "sticky left-0 z-1 max-w-44 truncate bg-card px-4 py-2.5 text-left font-medium";

export function HistoryTable({ periods }: { periods: PeriodSummary[] }) {
  const accounts = new Map(
    periods.flatMap((period) => period.accounts.map((account) => [account.accountId, account] as const)),
  );
  const totals = [
    { label: "Total aset", pick: (period: PeriodSummary) => period.assets },
    { label: "Dana titipan", pick: (period: PeriodSummary) => -period.entrusted },
    { label: "Kekayaan bersih", pick: (period: PeriodSummary) => period.net },
  ];
  return (
    <div className="overflow-x-auto rounded-2xl border bg-card" tabIndex={0} role="region" aria-label="Saldo per bulan">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-muted-foreground">
            <th scope="col" className={nameCell}>
              Aset
            </th>
            {periods.map(({ period }) => (
              <th key={period} scope="col" className={cn(cell, "font-medium")} title={formatPeriod(period)}>
                1 {shortMonth(period)} {period.slice(2, 4)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {[...accounts.values()].map((account) => (
            <tr key={account.accountId} className="border-b">
              <th scope="row" className={nameCell}>
                {account.name}
                <span className="block text-xs font-normal text-muted-foreground">
                  {OWNERSHIP_LABELS[account.ownership]}
                </span>
              </th>
              {periods.map((period) => {
                const amount = period.accounts.find((item) => item.accountId === account.accountId)?.amount;
                return (
                  <td key={period.period} className={cell}>
                    {amount === undefined ? <span className="text-muted-foreground">-</span> : <Money value={amount} />}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        <tfoot>
          {totals.map(({ label, pick }, index) => (
            <tr
              key={label}
              className={cn(index === 1 && "text-trust-soft-foreground", index === 2 && "border-t font-extrabold")}
            >
              <th scope="row" className={cn(nameCell, index === 2 ? "font-extrabold" : "font-semibold")}>
                {label}
              </th>
              {periods.map((period) => (
                <td key={period.period} className={cell}>
                  <Money value={pick(period)} />
                </td>
              ))}
            </tr>
          ))}
        </tfoot>
      </table>
    </div>
  );
}
