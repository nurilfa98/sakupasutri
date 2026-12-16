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
