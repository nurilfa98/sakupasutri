// Operasi Ruang Keluarga yang dipakai lebih dari satu fitur. File ini tidak
// mengecek hak akses; pemanggil yang wajib.

import "server-only";
import { eq, inArray } from "drizzle-orm";
import type { Transaction } from "@/lib/db";
import {
  activityLogs,
  assetAccounts,
  assetBalances,
  balancePeriods,
  entrustedFunds,
  fundLoans,
  fundPlacements,
  fundTransactions,
  fundViewers,
  householdMembers,
  households,
  invitations,
  loanRepayments,
  subscriptions,
} from "@/lib/db/schema";

// Menghapus SELURUH isi satu Ruang Keluarga, dari tabel anak ke tabel induk
// karena semua foreign key RESTRICT. Mengembalikan kunci foto bukti yang harus
// dihapus dari penyimpanan SETELAH transaksi berhasil.
//
// Tabel baru yang menempel ke Ruang Keluarga wajib ditambahkan di sini. Kalau
// lupa, database menolak penghapusannya (bukan menyisakan data yatim).
export async function deleteHouseholdTree(tx: Transaction, householdId: string): Promise<string[]> {
  // Dikunci lebih dulu agar tidak ada catatan baru masuk di tengah penghapusan.
  await tx.select({ id: households.id }).from(households).where(eq(households.id, householdId)).for("update");

  const funds = tx
    .select({ id: entrustedFunds.id })
    .from(entrustedFunds)
    .where(eq(entrustedFunds.householdId, householdId));
  const loans = tx.select({ id: fundLoans.id }).from(fundLoans).where(inArray(fundLoans.entrustedFundId, funds));
  const periods = tx
    .select({ id: balancePeriods.id })
    .from(balancePeriods)
    .where(eq(balancePeriods.householdId, householdId));

  const repaymentProofs = await tx
    .delete(loanRepayments)
    .where(inArray(loanRepayments.fundLoanId, loans))
    .returning({ key: loanRepayments.proofKey });
  const loanProofs = await tx
    .delete(fundLoans)
    .where(inArray(fundLoans.entrustedFundId, funds))
    .returning({ key: fundLoans.proofKey });
  const transactionProofs = await tx
    .delete(fundTransactions)
    .where(inArray(fundTransactions.entrustedFundId, funds))
    .returning({ key: fundTransactions.proofKey });

  await tx.delete(fundPlacements).where(inArray(fundPlacements.entrustedFundId, funds));
  await tx.delete(fundViewers).where(inArray(fundViewers.entrustedFundId, funds));
  await tx.delete(invitations).where(eq(invitations.householdId, householdId));
  await tx.delete(activityLogs).where(eq(activityLogs.householdId, householdId));
  await tx.delete(entrustedFunds).where(eq(entrustedFunds.householdId, householdId));
  await tx.delete(assetBalances).where(inArray(assetBalances.balancePeriodId, periods));
  await tx.delete(balancePeriods).where(eq(balancePeriods.householdId, householdId));
  await tx.delete(assetAccounts).where(eq(assetAccounts.householdId, householdId));
  await tx.delete(subscriptions).where(eq(subscriptions.householdId, householdId));
  await tx.delete(householdMembers).where(eq(householdMembers.householdId, householdId));
  await tx.delete(households).where(eq(households.id, householdId));

  return [...repaymentProofs, ...loanProofs, ...transactionProofs].flatMap(({ key }) => (key ? [key] : []));
}

// Belum berisi apa pun dan hanya beranggotakan pemiliknya? Ruang seperti ini
// boleh diganti saat pemiliknya menerima undangan pasangan.
export async function isHouseholdEmpty(tx: Transaction, householdId: string): Promise<boolean> {
  const [account] = await tx
    .select({ id: assetAccounts.id })
    .from(assetAccounts)
    .where(eq(assetAccounts.householdId, householdId))
    .limit(1);
  const [fund] = await tx
    .select({ id: entrustedFunds.id })
    .from(entrustedFunds)
    .where(eq(entrustedFunds.householdId, householdId))
    .limit(1);
  const members = await tx
    .select({ id: householdMembers.id })
    .from(householdMembers)
    .where(eq(householdMembers.householdId, householdId));
  return !account && !fund && members.length === 1;
}
