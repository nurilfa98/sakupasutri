// Konfirmasi password untuk tindakan sensitif milik akun sendiri (keluarkan
// perangkat, hapus akun). Melindungi kasus HP atau laptop tertinggal dalam keadaan
// login: yang memegangnya tidak bisa bertindak tanpa tahu password.
//
// - Akun yang hanya memakai Google tidak punya password, jadi langsung lolos.
// - Percobaan salah dibatasi seperti login (login_attempts), dengan kunci
//   "sesi:<userId>" agar tidak ikut mengunci login akun itu.

import "server-only";
import type { verifySession } from "@/lib/auth/dal";
import { verifyPassword } from "@/lib/auth/password";
import { getClientIp } from "@/lib/request";
import type { ActionResult } from "@/types/action-result";
import { findUserCredentials } from "./queries";
import { checkLoginRateLimit, recordLoginAttempt } from "./rate-limit";

type Actor = Awaited<ReturnType<typeof verifySession>>;

// null = password benar. Selain itu hasil yang langsung dikembalikan ke form.
export async function confirmPassword(actor: Actor, formData: FormData): Promise<ActionResult | null> {
  const account = await findUserCredentials(actor.id);
  if (account && !account.passwordHash) return null;

  const ip = await getClientIp();
  const key = `sesi:${actor.id}`;
  const limit = await checkLoginRateLimit(key, ip);
  if (limit.limited) {
    return {
      success: false,
      message: `Terlalu banyak percobaan. Coba lagi dalam ${limit.retryAfterMinutes} menit.`,
    };
  }

  const password = formData.get("password");
  if (typeof password !== "string" || password.length === 0 || password.length > 200) {
    return {
      success: false,
      message: "Periksa kembali isian Anda.",
      fieldErrors: { password: ["Masukkan password Anda"] },
    };
  }
  if (!account || !(await verifyPassword(password, account.passwordHash))) {
    await recordLoginAttempt(key, ip, false);
    return {
      success: false,
      message: "Periksa kembali isian Anda.",
      fieldErrors: { password: ["Password salah"] },
    };
  }
  return null;
}
