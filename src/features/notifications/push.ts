// Notifikasi HP (Web Push): kabar yang sama dengan lonceng, tetapi muncul di layar
// HP walau aplikasinya tertutup. Gratis dan tanpa akun pihak ketiga; server ini
// menandatangani kirimannya dengan kunci VAPID dari .env, lalu menyerahkannya ke
// layanan push milik browser (Google, Apple, Mozilla, Microsoft). Isinya
// terenkripsi sampai ke HP penerima.
//
// Fitur lain TIDAK memanggil file ini langsung: cukup createNotification()
// (service.ts), kiriman ke HP menyusul otomatis.
//
// Isi kabar bisa terbaca di layar kunci, jadi jangan pernah memuat nominal.
//
// Referensi:
// - node_modules/next/dist/docs/01-app/02-guides/progressive-web-apps.md
// - https://github.com/web-push-libs/web-push

import "server-only";
import { and, desc, eq, inArray, isNull, or } from "drizzle-orm";
import { io } from "next/cache";
import { sendNotification, WebPushError } from "web-push";
import { db } from "@/lib/db";
import { notifications, pushDevices, users } from "@/lib/db/schema";
import { env } from "@/lib/env";
import { logError } from "@/lib/error-log";

const MAX_DEVICES = 10;
const CONCURRENCY = 20;
const TTL_SECONDS = 24 * 60 * 60; // HP yang mati lebih lama dari ini tidak dikirimi kabar basi

type Device = { id: string; endpoint: string; publicKey: string; authSecret: string };
type Message = { tag: string; title: string; body: string | null; url: string };

// null = notifikasi HP tidak diaktifkan di server ini.
export const pushPublicKey = () => env.VAPID_PUBLIC_KEY ?? null;

const deviceColumns = {
  id: pushDevices.id,
  endpoint: pushDevices.endpoint,
  publicKey: pushDevices.publicKey,
  authSecret: pushDevices.authSecret,
};

// Mengirim notifikasi yang sudah tersimpan. Dipanggil SETELAH respons selesai, jadi
// kabar dari transaksi yang batal tidak ditemukan di sini dan tidak terkirim.
export async function pushNotifications(notificationIds: string[]) {
  if (!env.VAPID_PUBLIC_KEY || notificationIds.length === 0) return;
  try {
    const rows = await db
      .select({
        notificationId: notifications.id,
        title: notifications.title,
        body: notifications.body,
        device: deviceColumns,
      })
      .from(notifications)
      .innerJoin(users, and(eq(users.id, notifications.userId), eq(users.isActive, true)))
      .innerJoin(pushDevices, eq(pushDevices.userId, notifications.userId))
      .where(and(inArray(notifications.id, notificationIds), isNull(notifications.readAt)));

    for (let start = 0; start < rows.length; start += CONCURRENCY) {
      await Promise.all(
        rows.slice(start, start + CONCURRENCY).map(({ notificationId, title, body, device }) =>
          // Alamat ini menandai kabarnya sudah dibaca lalu membuka halaman tujuannya.
          deliver(device, { tag: notificationId, title, body, url: `/notifications/${notificationId}` }),
        ),
      );
    }
  } catch (error) {
    await logError(error, { source: "EXTERNAL", action: "notifikasi HP", userId: null, resolveUser: false });
  }
}

// Tidak pernah melempar error.
async function deliver(device: Device, message: Message) {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return;
  try {
    await sendNotification(
      { endpoint: device.endpoint, keys: { p256dh: device.publicKey, auth: device.authSecret } },
      JSON.stringify(message),
      {
        vapidDetails: {
          subject: vapidSubject(),
          publicKey: env.VAPID_PUBLIC_KEY,
          privateKey: env.VAPID_PRIVATE_KEY,
        },
        TTL: TTL_SECONDS,
        timeout: 10_000,
      },
    );
  } catch (error) {
    const status = error instanceof WebPushError ? error.statusCode : null;
    // Izin dicabut atau aplikasinya dihapus dari HP.
    if (status === 404 || status === 410) {
      await db
        .delete(pushDevices)
        .where(eq(pushDevices.id, device.id))
        .catch(() => undefined);
      return;
    }
    await logError(error, {
      source: "EXTERNAL",
      action: "notifikasi HP",
      userId: null,
      resolveUser: false,
      context: { status, service: new URL(device.endpoint).hostname },
    });
  }
}

// Identitas pengirim untuk layanan push, wajib berupa alamat https. Saat
// development (http://localhost) dipakai alamat pengganti.
function vapidSubject() {
  return env.NEXT_PUBLIC_APP_URL.startsWith("https://") ? env.NEXT_PUBLIC_APP_URL : "https://example.com";
}

// ---------------------------------------------------------------------------
// Perangkat
// ---------------------------------------------------------------------------

export async function isPushEnabled(userId: string, deviceId: string | null): Promise<boolean> {
  if (!deviceId) return false;
  await io();
  const [row] = await db
    .select({ id: pushDevices.id })
    .from(pushDevices)
    .where(and(eq(pushDevices.userId, userId), eq(pushDevices.deviceId, deviceId)))
    .limit(1);
  return !!row;
}

export async function savePushDevice(
  userId: string,
  deviceId: string,
  subscription: Pick<Device, "endpoint" | "publicKey" | "authSecret">,
): Promise<Device> {
  return db.transaction(async (tx) => {
    // Satu browser hanya untuk akun yang terakhir mengaktifkannya.
    await tx
      .delete(pushDevices)
      .where(or(eq(pushDevices.deviceId, deviceId), eq(pushDevices.endpoint, subscription.endpoint)));
    const [created] = await tx
      .insert(pushDevices)
      .values({ userId, deviceId, ...subscription })
      .returning(deviceColumns);

    const owned = await tx
      .select({ id: pushDevices.id })
      .from(pushDevices)
      .where(eq(pushDevices.userId, userId))
      .orderBy(desc(pushDevices.createdAt));
    const surplus = owned.slice(MAX_DEVICES).map((row) => row.id);
    if (surplus.length > 0) await tx.delete(pushDevices).where(inArray(pushDevices.id, surplus));
    return created;
  });
}

export async function removePushDevice(userId: string, deviceId: string) {
  await db.delete(pushDevices).where(and(eq(pushDevices.userId, userId), eq(pushDevices.deviceId, deviceId)));
}

// Kabar pertama sesudah diaktifkan, supaya pengguna tahu bentuknya. Tidak masuk lonceng.
export async function sendWelcomePush(device: Device) {
  await deliver(device, {
    tag: "welcome",
    title: "Notifikasi sudah aktif",
    body: "Kabar berikutnya akan muncul seperti ini.",
    url: "/notifications",
  });
}
