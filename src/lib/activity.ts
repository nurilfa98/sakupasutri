// Pencatat riwayat perubahan data keuangan (tabel activity_logs). Dipakai semua
// fitur keuangan: aset, saldo, dana titipan, pinjaman, undangan.
//
// - `entrustedFundId` terisi → tampil di "Riwayat" dana titipan dan TERLIHAT oleh
//   keluarga besar. Jangan pernah mengisi data aset pribadi di sana.
// - kosong → hanya terlihat suami & istri.
//
// Selalu dipanggil di dalam transaksi yang sama dengan perubahannya.

import "server-only";
import type { Transaction } from "@/lib/db";
import { activityLogs } from "@/lib/db/schema";

// Labelnya ada di features/activity/constants.ts.
export type ActivityAction =
  | "HOUSEHOLD_CREATED"
  | "HOUSEHOLD_UPDATED"
  | "MEMBER_INVITED"
  | "MEMBER_JOINED"
  | "MEMBER_REMOVED"
  | "MEMBER_LEFT"
  | "ASSET_CREATED"
  | "ASSET_UPDATED"
  | "ASSET_CLOSED"
  | "ASSET_REOPENED"
  | "ASSET_DELETED"
  | "BALANCE_SAVED"
  | "FUND_CREATED"
  | "FUND_UPDATED"
  | "FUND_DELETED"
  | "TRANSACTION_CREATED"
  | "TRANSACTION_UPDATED"
  | "TRANSACTION_DELETED"
  | "LOAN_CREATED"
  | "LOAN_UPDATED"
  | "LOAN_DELETED"
  | "REPAYMENT_CREATED"
  | "REPAYMENT_DELETED"
  | "PLACEMENTS_SAVED"
  | "VIEWER_INVITED"
  | "VIEWER_JOINED"
  | "VIEWER_REMOVED";

type ActivityEntry = {
  householdId: string;
  entrustedFundId?: string | null;
  userId: string;
  action: ActivityAction;
  subject: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
};

export async function logActivity(entry: ActivityEntry, tx: Transaction) {
  await tx.insert(activityLogs).values({ ...entry, subject: entry.subject.slice(0, 200) });
}

// Hanya field yang benar-benar berubah, untuk oldValues / newValues.
export function diffValues<T extends Record<string, unknown>>(before: Record<string, unknown>, next: T) {
  const oldValues: Record<string, unknown> = {};
  const newValues: Record<string, unknown> = {};
  for (const key of Object.keys(next)) {
    if ((before[key] ?? null) !== (next[key] ?? null)) {
      oldValues[key] = before[key] ?? null;
      newValues[key] = next[key] ?? null;
    }
  }
  return { oldValues, newValues, changed: Object.keys(newValues).length > 0 };
}
