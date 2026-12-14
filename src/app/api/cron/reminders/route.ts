// GET /api/cron/reminders: pengingat catat saldo dan masa aktif, setiap hari pukul
// 08.00 WIB. Aman dipanggil berulang. Cara kerja dan keamanannya di lib/cron.ts.

import { sendReminders } from "@/features/notifications/reminders";
import { runCronTasks } from "@/lib/cron";

export async function GET(request: Request) {
  return runCronTasks(request, { "kirim pengingat": () => sendReminders() });
}
