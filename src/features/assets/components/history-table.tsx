// Tabel saldo per akun per bulan, ditutup baris total, titipan, suami, istri & bersama,
// dan kekayaan bersih (bentuk yang sama dengan lembar Excel bulanan). Bisa digeser ke samping;
// kolom nama tetap terlihat.

import { Fragment } from "react";
import { Money } from "@/components/money";
import { OWNERSHIP_LABELS, OWNERSHIPS, type Ownership } from "@/features/assets/constants";
import { Delta } from "@/features/balances/components/delta";
import type { PeriodSummary } from "@/features/balances/queries";
import { cn } from "@/lib/utils";
import { monthName } from "@/lib/periods";
import { ownerAmount, ownerChange, rowOwners, type HistoryRow } from "./history-rows";

const cell = "px-3 py-2.5 text-right whitespace-nowrap";
const nameCell = "sticky left-0 z-1 max-w-44 truncate bg-card px-4 py-2.5 text-left font-medium";

// Warna pudar tipis per pemilik. Disimpan sebagai variabel --tint lalu dilukis
// sebagai gambar di atas bg-card, supaya kolom nama yang menempel (sticky, harus
// buram) tetap berwarna sama dengan sel lainnya.
const OWNERSHIP_TINT: Record<Ownership, string> = {
  HUSBAND: "[--tint:color-mix(in_oklab,var(--brand)_8%,transparent)]",
  WIFE: "[--tint:color-mix(in_oklab,var(--chart-4)_16%,transparent)]",
  JOINT: "[--tint:color-mix(in_oklab,var(--color-sky-500)_11%,transparent)]",
};
const TINT_CELLS = "[&>*]:bg-[linear-gradient(var(--tint),var(--tint))]";

export function HistoryTable({ rows }: { rows: HistoryRow[] }) {
  const periods = rows.map(({ period }) => period);
  // Dikelompokkan per pemilik (suami, istri, bersama); urutan di dalamnya tetap.
  const accounts = [
    ...new Map(
      periods.flatMap((period) => period.accounts.map((account) => [account.accountId, account] as const)),
    ).values(),
  ].sort((a, b) => OWNERSHIPS.indexOf(a.ownership) - OWNERSHIPS.indexOf(b.ownership));
  const totals = [
    { label: "Total aset", pick: (period: PeriodSummary) => period.assets },
    { label: "Dana titipan", pick: (period: PeriodSummary) => -period.entrusted },
    { label: "Kekayaan bersih", pick: (period: PeriodSummary) => period.net },
  ];
  const owners = rowOwners(rows);
  return (
    <div
      className="overflow-x-auto rounded-2xl border bg-card outline-none"
      tabIndex={0}
      role="region"
      aria-label="Saldo per bulan"
    >
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-muted-foreground">
            <th scope="col" className={nameCell}>
              Aset
            </th>
            {periods.map(({ period }) => (
              <th key={period} scope="col" className={cn(cell, "font-medium")}>
                {monthName(period)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => (
            <tr key={account.accountId} className={cn("border-b", TINT_CELLS, OWNERSHIP_TINT[account.ownership])}>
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
            <Fragment key={label}>
              {/* Suami, istri & bersama: pola yang sama dengan Kekayaan bersih (nominal, lalu selisih dari
                  bulan lalu), tepat setelah Dana titipan karena titipan sudah dikurangkan dari pemegangnya. */}
              {index === 2 &&
                owners.map((owner) => (
                  <Fragment key={owner}>
                    <tr className="[&>*]:pb-0.5">
                      <th scope="row" className={cn(nameCell, "font-semibold")}>
                        {OWNERSHIP_LABELS[owner]}
                      </th>
                      {periods.map((period) => {
                        const amount = ownerAmount(period, owner);
                        return (
                          <td key={period.period} className={cell}>
                            {amount === null ? (
                              <span className="text-muted-foreground">-</span>
                            ) : (
                              <Money value={amount} />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                    <tr className="text-muted-foreground [&>*]:pt-0">
                      <th scope="row" className={cn(nameCell, "text-xs font-normal")}>
                        Selisih dari bulan lalu
                      </th>
                      {rows.map((row) => {
                        const change = ownerChange(row, owner);
                        return (
                          <td key={row.period.period} className={cell}>
                            {change === null ? <span>-</span> : <Delta value={change} className="text-xs" />}
                          </td>
                        );
                      })}
                    </tr>
                  </Fragment>
                ))}
              <tr
                className={cn(
                  index === 1 && "text-trust-soft-foreground",
                  index === 2 && "border-t font-extrabold [&>*]:pb-0.5",
                )}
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
            </Fragment>
          ))}
          <tr className="text-muted-foreground [&>*]:pt-0">
            <th scope="row" className={cn(nameCell, "text-xs font-normal")}>
              Selisih dari bulan lalu
            </th>
            {rows.map(({ period, before }) => (
              <td key={period.period} className={cell}>
                {before ? <Delta value={period.net - before.net} className="text-xs" /> : <span>-</span>}
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
