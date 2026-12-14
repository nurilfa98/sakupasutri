// Isi file unduhan data milik satu Ruang Keluarga. Pemanggil wajib memakai
// householdId dari features/households/access.ts.

import "server-only";
import { ASSET_KIND_LABELS, OWNERSHIP_LABELS } from "@/features/assets/constants";
import { listPeriodSummaries } from "@/features/balances/queries";
import { FUND_CATEGORY_LABELS } from "@/features/funds/constants";
import { listFunds, listLoans, listRepayments, listTransactions } from "@/features/funds/queries";
import type { CsvValue } from "@/lib/csv";

// Satu baris per aset, satu kolom per bulan.
export async function exportAssets(householdId: string): Promise<CsvValue[][]> {
  const periods = await listPeriodSummaries(householdId);
  const accounts = new Map(periods.flatMap((period) => period.accounts.map((account) => [account.accountId, account])));
  const total = (label: string, pick: (period: (typeof periods)[number]) => number) => [
    label,
    null,
    null,
    ...periods.map(pick),
  ];
  return [
    ["Aset", "Milik", "Jenis", ...periods.map((period) => period.period)],
    ...[...accounts.values()].map((account) => [
      account.name,
      OWNERSHIP_LABELS[account.ownership],
      ASSET_KIND_LABELS[account.kind],
      ...periods.map(
        (period) => period.accounts.find(({ accountId }) => accountId === account.accountId)?.amount ?? null,
      ),
    ]),
    total("Total aset", (period) => period.assets),
    total("Dana titipan", (period) => period.entrusted),
    total("Kekayaan bersih", (period) => period.net),
  ];
}

// Satu baris per catatan. Jumlah kolom "Masuk" dikurangi "Keluar" = uang yang dipegang.
export async function exportFunds(householdId: string): Promise<CsvValue[][]> {
  const rows: CsvValue[][] = [["Dana", "Tanggal", "Jenis", "Keterangan", "Kategori", "Nama", "Masuk", "Keluar"]];
  for (const fund of await listFunds(householdId)) {
    const [transactions, loans] = await Promise.all([listTransactions(fund.id), listLoans(fund.id)]);
    const repayments = await listRepayments(loans.map((loan) => loan.id));
    for (const item of transactions) {
      const isIn = item.direction === "IN";
      rows.push([
        fund.name,
        item.transactionDate,
        isIn ? "Uang masuk" : "Uang keluar",
        item.description,
        item.category && FUND_CATEGORY_LABELS[item.category],
        item.counterparty,
        isIn ? item.amount : null,
        isIn ? null : item.amount,
      ]);
    }
    for (const loan of loans) {
      rows.push([fund.name, loan.loanDate, "Pinjaman", loan.purpose, null, loan.borrowerName, null, loan.amount]);
      for (const item of repayments.filter(({ fundLoanId }) => fundLoanId === loan.id)) {
        rows.push([fund.name, item.repaymentDate, "Cicilan", item.note, null, loan.borrowerName, item.amount, null]);
      }
    }
  }
  return rows;
}
