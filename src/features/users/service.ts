// Penghapusan akun secara permanen. File ini tidak mengecek permission; pemanggil
// yang wajib.

import "server-only";
import { and, eq, inArray, or } from "drizzle-orm";
import { deleteHouseholdTree } from "@/features/households/service";
import type { Transaction } from "@/lib/db";
import {
  activityLogs,
  assetAccounts,
  assetBalances,
  auditLogs,
  authTokens,
  balancePeriods,
  entrustedFunds,
  errorLogs,
  fundLoans,
  fundPlacements,
  fundTransactions,
  fundViewers,
  householdMembers,
  households,
  invitations,
  loanRepayments,
  loginAttempts,
  notifications,
  pushDevices,
  sessions,
  subscriptions,
  users,
} from "@/lib/db/schema";

// Menghapus akun beserta semua datanya, dari tabel anak ke tabel induk:
// - Pemilik Ruang Keluarga → seluruh isi Ruang Keluarga ikut terhapus (aset dan
//   saldo suami & istri, dana titipan, pinjaman, riwayat). Akun login pasangan dan
//   keluarga tetap ada, tanpa isi.
// - Anggota (bukan pemilik) → data Ruang Keluarga tetap milik pemiliknya.
// - Pengamat → hanya aksesnya yang hilang.
//
// Catatan milik ORANG LAIN yang pernah disentuh akun ini tetap ada, dengan pelaku
// dikosongkan ("Akun terhapus"). Mengembalikan kunci foto bukti untuk dihapus
// dari penyimpanan setelah transaksi berhasil.
export async function deleteAccount(tx: Transaction, user: { id: string; email: string }): Promise<string[]> {
  const [membership] = await tx.select().from(householdMembers).where(eq(householdMembers.userId, user.id));

  let proofKeys: string[] = [];
  if (membership?.memberRole === "OWNER") {
    proofKeys = await deleteHouseholdTree(tx, membership.householdId);
  } else if (membership) {
    await tx.delete(householdMembers).where(eq(householdMembers.id, membership.id));
  }

  // Data pribadi akun.
  await tx.delete(fundViewers).where(eq(fundViewers.userId, user.id));
  await tx.delete(sessions).where(eq(sessions.userId, user.id));
  await tx.delete(authTokens).where(eq(authTokens.userId, user.id));
  await tx.delete(notifications).where(eq(notifications.userId, user.id));
  await tx.delete(pushDevices).where(eq(pushDevices.userId, user.id));
  // Termasuk kunci berawalan dari features/auth (lupa password, daftar, sesi).
  await tx
    .delete(loginAttempts)
    .where(
      inArray(loginAttempts.email, [user.email, `reset:${user.email}`, `daftar:${user.email}`, `sesi:${user.id}`]),
    );
  await tx
    .delete(auditLogs)
    .where(or(eq(auditLogs.userId, user.id), and(eq(auditLogs.entityName, "users"), eq(auditLogs.entityId, user.id))));

  // Jejak pelaku di data milik orang lain. updatedAt sengaja ikut ditulis ulang
  // oleh Drizzle ($onUpdate); nilainya tidak ditampilkan di mana pun.
  for (const table of [
    households,
    subscriptions,
    assetAccounts,
    balancePeriods,
    assetBalances,
    entrustedFunds,
    fundTransactions,
    fundLoans,
    loanRepayments,
    fundPlacements,
  ]) {
    await tx.update(table).set({ createdBy: null }).where(eq(table.createdBy, user.id));
    await tx.update(table).set({ updatedBy: null }).where(eq(table.updatedBy, user.id));
  }
  await tx.update(fundViewers).set({ createdBy: null }).where(eq(fundViewers.createdBy, user.id));
  await tx.update(invitations).set({ createdBy: null }).where(eq(invitations.createdBy, user.id));
  await tx.update(invitations).set({ acceptedBy: null }).where(eq(invitations.acceptedBy, user.id));
  await tx.update(activityLogs).set({ userId: null }).where(eq(activityLogs.userId, user.id));
  await tx.update(errorLogs).set({ userId: null }).where(eq(errorLogs.userId, user.id));

  await tx.delete(users).where(eq(users.id, user.id));
  return proofKeys;
}
