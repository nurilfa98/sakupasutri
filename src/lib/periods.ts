// Periode pencatatan saldo: satu bulan, diwakili tanggal 1 ("2026-12-01").
// Fungsi murni tanpa akses server, aman dipakai di browser.

import { MONTH_NAMES } from "@/lib/format";

const PERIOD_PATTERN = /^(\d{4})-(0[1-9]|1[0-2])(-01)?$/;

// Menerima "2026-12" (dari URL/pemilih bulan) maupun "2026-12-01".
export function parsePeriod(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = PERIOD_PATTERN.exec(value);
  return match && Number(match[1]) >= 2000 && Number(match[1]) <= 2100 ? `${match[1]}-${match[2]}-01` : null;
}

// Batas tanggal catatan titipan yang ikut dihitung untuk satu periode: akhir bulan itu,
// atau `today` bila bulannya masih berjalan (titipan yang baru dipakai langsung terbaca).
// Keduanya "YYYY-MM-DD", jadi dibandingkan sebagai teks.
export function entrustedCutoff(period: string, today: string) {
  const lastDay = new Date(Date.UTC(Number(period.slice(0, 4)), Number(period.slice(5, 7)), 0)).getUTCDate();
  const monthEnd = `${period.slice(0, 7)}-${String(lastDay).padStart(2, "0")}`;
  return monthEnd < today ? monthEnd : today;
}

// "2026-12-01", 1 → "2027-01-01"
export function addMonths(period: string, count: number) {
  const index = Number(period.slice(0, 4)) * 12 + Number(period.slice(5, 7)) - 1 + count;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}-01`;
}

// "2026-12-01" → "2026-12"
export const periodMonth = (period: string) => period.slice(0, 7);

// "2026-12-01" → "Desember 2026"
export function formatPeriod(period: string) {
  return `${MONTH_NAMES[Number(period.slice(5, 7)) - 1]} ${period.slice(0, 4)}`;
}

// "2026-12-01" → "Desember" (tanpa tahun; untuk tampilan yang sudah dibatasi per tahun)
export const monthName = (period: string) => MONTH_NAMES[Number(period.slice(5, 7)) - 1];

// "2026-12-01" → "Des"
export const shortMonth = (period: string) => MONTH_NAMES[Number(period.slice(5, 7)) - 1].slice(0, 3);
