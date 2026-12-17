// Pencatat audit log KEAMANAN AKUN: login, ganti password, dan tindakan admin
// platform terhadap akun. Dilihat admin platform di halaman /audit.
//
// PENTING: perubahan data keuangan (aset, dana titipan, undangan) TIDAK dicatat
// di sini melainkan lewat logActivity (lib/activity.ts), supaya isinya tidak
// terlihat admin platform.
//
// Aturan pakai:
// - Panggil SETELAH aksi berhasil, dengan data sebelum (oldValues) dan
//   sesudah (newValues) perubahan.
// - Jangan simpan data rahasia (password, token) di oldValues/newValues.
// - Untuk perubahan data penting, kirim `tx` agar log ikut transaksi yang sama:
//   kalau perubahan gagal/di-rollback, log-nya juga batal.
//
// Referensi: https://orm.drizzle.team/docs/transactions

import "server-only";
import { db, type Executor } from "@/lib/db";
import { auditLogs } from "@/lib/db/schema";

// Format: <ENTITAS>_<AKSI> KAPITAL. Daftarkan labelnya di features/audit/constants.ts.
export type AuditAction =
  | "LOGIN_SUCCESS"
  | "LOGIN_FAILED"
  | "LOGOUT"
  | "SESSION_REVOKED"
  | "PASSWORD_CHANGED"
  | "PASSWORD_RESET"
  | "USER_REGISTERED"
  | "EMAIL_VERIFIED"
  | "GOOGLE_LINKED"
  | "USER_UPDATED"
  | "USER_ACTIVATED"
  | "USER_DEACTIVATED"
  | "USER_DELETED"
  | "USER_SELF_DELETED"
  | "SUBSCRIPTION_EXTENDED"
  | "SUBSCRIPTION_CANCELLED";

type AuditEntry = {
  userId: string | null; // pelaku
  action: AuditAction;
  entityName: string; // nama tabel yang terdampak, misal "users"
  entityId: string; // id baris yang terdampak
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
  ipAddress?: string | null;
};

export async function logAudit(entry: AuditEntry, tx: Executor = db) {
  await tx.insert(auditLogs).values(entry);
}
