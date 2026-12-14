// GET /api/cron/cleanup: menghapus data lama yang lewat masa simpannya, setiap hari
// pukul 02.00 WIB. Cara kerja dan keamanannya di lib/cron.ts.
//
// Tugas pembersihan baru ditambahkan ke daftar di bawah. Yang mengirim kabar ke
// pengguna bukan di sini, tetapi di /api/cron/reminders (jam yang wajar).

import { purgeOldAuthTokens } from "@/features/auth/auth-tokens";
import { purgeOldLoginAttempts } from "@/features/auth/rate-limit";
import { purgeOldSessions } from "@/features/auth/sessions";
import { purgeOldErrorLogs } from "@/features/error-logs/queries";
import { purgeOldNotifications } from "@/features/notifications/service";
import { runCronTasks } from "@/lib/cron";

export async function GET(request: Request) {
  return runCronTasks(request, {
    "hapus notifikasi lama": () => purgeOldNotifications(),
    "hapus catatan error lama": () => purgeOldErrorLogs(),
    "hapus riwayat perangkat login": () => purgeOldSessions(),
    "hapus catatan percobaan login": () => purgeOldLoginAttempts(),
    "hapus token email kedaluwarsa": () => purgeOldAuthTokens(),
  });
}
