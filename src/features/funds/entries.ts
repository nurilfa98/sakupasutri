// Menggabungkan uang masuk, uang keluar, pinjaman, dan cicilan menjadi satu
// daftar "Catatan" yang sama untuk pengelola dan keluarga besar. Hanya teks dan
// angka yang siap tampil yang dikirim ke browser.

import "server-only";
import { formatDateOnly } from "@/lib/dates";
import { MONTH_NAMES } from "@/lib/format";
import { FUND_CATEGORY_LABELS, isInPeriod, UNDATED_PERIOD, type FundCategory } from "./constants";
import type { FundTransaction, Loan, Repayment } from "./queries";

export type FundEntry = {
  id: string;
  kind: "IN" | "OUT" | "LOAN" | "REPAYMENT";
  category: FundCategory | null;
  title: string;
  detail: string; // kategori, pihak terkait
  amount: number; // positif = uang masuk ke dana
  dateLabel: string | null; // null = data lama tanpa tanggal
  groupLabel: string; // "Desember" (tahunnya sudah dipilih di filter) atau "Tanpa tanggal"
  proofHref: string | null;
  editHref: string | null; // hanya untuk pengelola
};

// `data.loans` berisi semua pinjaman dana (untuk nama peminjam di cicilan); yang
// jadi catatan hanya pinjaman pada `period`. Transaksi dan cicilan sudah
// diambil per periode oleh queriesnya.
export function buildFundEntries(
  data: { transactions: FundTransaction[]; loans: Loan[]; repayments: Repayment[] },
  period: string,
  managedFundId?: string, // diisi hanya di halaman pengelola
): FundEntry[] {
  const base = managedFundId ? `/funds/${managedFundId}` : null;
  const loans = new Map(data.loans.map((loan) => [loan.id, loan]));
  type Dated = { date: string | null; entry: Omit<FundEntry, "dateLabel" | "groupLabel"> };

  // Pada tanggal yang sama, cicilan tampil di atas pinjamannya.
  const rows: Dated[] = [
    ...data.repayments.map((row) => ({
      date: row.repaymentDate,
      entry: {
        id: row.id,
        kind: "REPAYMENT" as const,
        category: null,
        title: `Cicilan ${loans.get(row.fundLoanId)?.borrowerName ?? ""}`.trim(),
        detail: row.note ?? "Pengembalian pinjaman",
        amount: row.amount,
        proofHref: row.proofKey ? `/api/proofs/repayment/${row.id}` : null,
        editHref: base && `${base}/loans/${row.fundLoanId}`,
      },
    })),
    ...data.transactions.map((row) => ({
      date: row.transactionDate,
      entry: {
        id: row.id,
        kind: row.direction,
        category: row.category,
        title: row.description,
        detail: [
          row.direction === "IN" ? "Uang masuk" : row.category && FUND_CATEGORY_LABELS[row.category],
          row.counterparty,
        ]
          .filter(Boolean)
          .join(" · "),
        amount: row.direction === "IN" ? row.amount : -row.amount,
        proofHref: row.proofKey ? `/api/proofs/transaction/${row.id}` : null,
        editHref: base && `${base}/transactions/${row.id}`,
      },
    })),
    ...data.loans
      .filter((loan) => isInPeriod(loan.loanDate, period))
      .map((loan) => ({
        date: loan.loanDate,
        entry: {
          id: loan.id,
          kind: "LOAN" as const,
          category: null,
          title: `Dipinjam ${loan.borrowerName}`,
          detail: `Pinjaman · ${loan.purpose}`,
          amount: -loan.amount,
          proofHref: loan.proofKey ? `/api/proofs/loan/${loan.id}` : null,
          editHref: base && `${base}/loans/${loan.id}`,
        },
      })),
  ];

  // Terbaru dulu; yang tanpa tanggal di akhir dengan urutan aslinya (sort stabil).
  return rows
    .sort((a, b) => (a.date === b.date ? 0 : a.date === null ? 1 : b.date === null ? -1 : a.date < b.date ? 1 : -1))
    .map(({ date, entry }) => ({
      ...entry,
      dateLabel: date && formatDateOnly(date),
      groupLabel: date ? MONTH_NAMES[Number(date.slice(5, 7)) - 1] : "Tanpa tanggal",
    }));
}

// Pilihan tahun di judul Catatan: tahun berjalan selalu ada (walau belum ada
// catatan), lalu tahun-tahun lain terbaru dulu, "Tanpa tanggal" paling akhir.
export function entryPeriodOptions(
  available: { years: string[]; hasUndated: boolean },
  currentYear: string,
): { value: string; label: string }[] {
  const years = [...new Set([currentYear, ...available.years])].sort((a, b) => b.localeCompare(a));
  const options = years.map((year) => ({ value: year, label: year }));
  return available.hasUndated ? [...options, { value: UNDATED_PERIOD, label: "Tanpa tanggal" }] : options;
}

// Total uang keluar per kategori, terbesar dulu.
export function spendingByCategory(transactions: FundTransaction[]): { category: FundCategory; amount: number }[] {
  const totals = new Map<FundCategory, number>();
  for (const { direction, category, amount } of transactions) {
    if (direction === "OUT") totals.set(category ?? "OTHER", (totals.get(category ?? "OTHER") ?? 0) + amount);
  }
  return [...totals].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount);
}
