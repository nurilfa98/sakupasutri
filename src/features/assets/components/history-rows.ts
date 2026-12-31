// Bahan tampilan saldo per bulan: tiap bulan beserta bulan sebelumnya (untuk
// selisih kekayaan bersih). Dipakai daftar HP dan tabel desktop.

import type { PeriodSummary } from "@/features/balances/queries";
import { OWNERSHIPS, type Ownership } from "@/features/assets/constants";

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

// Pemilik (suami, istri, bersama) yang punya akun di salah satu bulan ini; yang tidak punya
// tidak ditampilkan.
export function rowOwners(rows: HistoryRow[]): Ownership[] {
  return OWNERSHIPS.filter((owner) =>
    rows.some(({ period }) => period.accounts.some((account) => account.ownership === owner)),
  );
}

// Kekayaan bersih satu pemilik di satu bulan (titipan yang dipegang suami/istri sudah
// dikurangkan; aset bersama tidak). null = belum ada saldo bulan tersebut, jadi angkanya
// tidak berarti.
export function ownerAmount(summary: PeriodSummary, owner: Ownership): number | null {
  return summary.accounts.some((account) => account.ownership === owner) ? summary.byOwnership[owner] : null;
}

// Selisih dari bulan sebelumnya, tidak bergantung pada pasangannya. null = belum bisa
// dibandingkan: tidak ada bulan sebelumnya, atau orang itu belum mengisi di salah satu
// bulan (hasilnya akan menyesatkan).
export function ownerChange({ period, before }: HistoryRow, owner: Ownership): number | null {
  const now = ownerAmount(period, owner);
  const then = before ? ownerAmount(before, owner) : null;
  return now === null || then === null ? null : now - then;
}
