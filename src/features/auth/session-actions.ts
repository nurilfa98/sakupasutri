// Server Action menu Profil → "Perangkat yang sedang login":
// mengeluarkan satu perangkat atau semua perangkat lain milik akun sendiri.
//
// - Hanya sesi MILIK AKUN YANG SEDANG LOGIN yang bisa dicabut (userId dicocokkan
//   di query), tidak pernah sesi orang lain, termasuk oleh admin.
// - Wajib memasukkan password (kecuali akun yang hanya memakai Google, karena
//   tidak punya password). Ini melindungi kasus yang paling mungkin: HP atau
//   laptop tertinggal dalam keadaan login. Orang yang memegangnya tidak bisa
//   mengeluarkan perangkat pemilik tanpa tahu password.
// - Percobaan password salah dibatasi seperti login (login_attempts, kunci
//   "sesi:<userId>" agar tidak ikut mengunci login akun itu).
// - Perangkat ini sendiri keluar lewat tombol Keluar, bukan di sini.
//
// Perangkat yang dikeluarkan kembali ke halaman login pada permintaan
// berikutnya ke server (lib/auth/dal.ts memeriksa barisnya); halaman yang sudah
// tersimpan di browsernya bisa terlihat paling lama beberapa menit, tetapi
// tidak bisa mengubah data.

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { logAudit } from "@/lib/audit";
import { verifySession } from "@/lib/auth/dal";
import { getSession } from "@/lib/auth/session";
import { getClientIp } from "@/lib/request";
import type { ActionResult } from "@/types/action-result";
import { confirmPassword } from "./confirm-password";
import { revokeOtherSessionsOf, revokeSessionOf } from "./sessions";

const NOT_FOUND = { success: false, message: "Perangkat tidak ditemukan atau sudah keluar." } as const;

export async function revokeSession(sessionId: string, formData: FormData): Promise<ActionResult> {
  const actor = await verifySession();
  const id = z.string().min(1).max(36).safeParse(sessionId);
  if (!id.success) return NOT_FOUND;
  const { sessionId: currentId } = await getSession();
  if (id.data === currentId) {
    return { success: false, message: "Untuk keluar dari perangkat ini, pakai tombol Keluar di menu pengguna." };
  }

  const failure = await confirmPassword(actor, formData);
  if (failure) return failure;

  const label = await revokeSessionOf(actor.id, id.data, "REVOKED");
  if (!label) return NOT_FOUND;

  await logAudit({
    userId: actor.id,
    action: "SESSION_REVOKED",
    entityName: "users",
    entityId: actor.id,
    newValues: { device: label },
    ipAddress: await getClientIp(),
  });
  revalidatePath("/account/security");
  return { success: true, data: undefined };
}

export async function revokeOtherSessions(formData: FormData): Promise<ActionResult> {
  const actor = await verifySession();
  const { sessionId: currentId } = await getSession();

  const failure = await confirmPassword(actor, formData);
  if (failure) return failure;

  const count = await revokeOtherSessionsOf(actor.id, currentId ?? null, "REVOKED");
  if (count === 0) return { success: false, message: "Tidak ada perangkat lain yang sedang login." };

  await logAudit({
    userId: actor.id,
    action: "SESSION_REVOKED",
    entityName: "users",
    entityId: actor.id,
    newValues: { device: "Semua perangkat lain", devices: count },
    ipAddress: await getClientIp(),
  });
  revalidatePath("/account/security");
  return { success: true, data: undefined };
}
