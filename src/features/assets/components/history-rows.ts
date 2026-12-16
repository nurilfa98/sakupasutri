// Bahan tampilan saldo per bulan: tiap bulan beserta bulan sebelumnya (untuk
// selisih kekayaan bersih). Dipakai daftar HP dan tabel desktop.

import type { PeriodSummary } from "@/features/balances/queries";

export type HistoryRow = { period: PeriodSummary; before?: PeriodSummary };

// `periods` dari yang paling lama. Hasil: bulan pada `year` ("2026"), terbaru dulu.
// Bulan sebelumnya diambil dari seluruh data, jadi Januari tetap punya selisih
// terhadap Desember tahun lalu.
export function buildHistoryRows(periods: PeriodSummary[], year: string): HistoryRow[] {
  return periods
    .map((period, index) => ({ period, before: periods[index - 1] }))
    .filter(({ period }) => period.period.startsWith(year))
    .reverse();
}
