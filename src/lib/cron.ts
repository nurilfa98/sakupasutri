// Kerangka endpoint terjadwal app/api/cron/*, dipanggil penjadwal (bukan user).
//
// Satu tugas gagal tidak menggagalkan tugas lain: error dicatat ke error_logs
// (sumber CRON) dan hasilnya `null`.
//
// Keamanan: wajib header `Authorization: Bearer <CRON_SECRET>`. Vercel Cron
// mengirim header ini otomatis bila env CRON_SECRET diisi (jadwal di vercel.json).
// Di hosting lain, pakai penjadwal apa pun (crontab, cron-job.org, dll) yang
// memanggil URL-nya dengan header tersebut. Route /api/cron/ dikecualikan dari cek
// login di proxy.ts (tidak ada cookie).
//
// Referensi: https://vercel.com/docs/cron-jobs/manage-cron-jobs#securing-cron-jobs

import "server-only";
import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { env } from "@/lib/env";
import { logError } from "@/lib/error-log";

// Kunci = nama tugas (muncul di error log bila gagal).
export async function runCronTasks(request: Request, tasks: Record<string, () => Promise<unknown>>) {
  if (!env.CRON_SECRET) {
    return NextResponse.json({ error: "CRON_SECRET belum diatur" }, { status: 503 });
  }
  if (!isAuthorized(request.headers.get("authorization"), env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const results: Record<string, unknown> = {};
  for (const [action, task] of Object.entries(tasks)) {
    results[action] = await task().catch(async (error: unknown) => {
      await logError(error, { source: "CRON", action });
      return null;
    });
  }
  return NextResponse.json({ ok: true, results }, { headers: { "Cache-Control": "no-store" } });
}

// Perbandingan waktu-konstan agar secret tidak bisa ditebak dari lama respons.
function isAuthorized(header: string | null, secret: string) {
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(header ?? "");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
