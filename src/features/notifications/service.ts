// Layanan notifikasi: membuat, menandai dibaca, dan membersihkan baris di tabel
// `notifications`.
//
// Setiap kabar tampil di lonceng dan halaman /notifications, lalu otomatis dikirim
// ke HP yang mengaktifkan notifikasi (push.ts). Karena bisa muncul di layar kunci,
// judul dan isinya TIDAK BOLEH memuat nominal uang.
//
// Email TIDAK dikirim dari sini. Kalau sebuah peristiwa juga perlu dikabarkan lewat
// email, fitur pemanggil memanggil lib/email.ts SECARA TERPISAH.
//
// Contoh pemakaian dari Server Action fitur lain:
//
//     await createNotification({
//       userId: targetUser.id,
//       kind: "SUCCESS",
//       title: "Sinta menerima undangan Anda",
//       body: household.name,
//       href: "/account/household",
//     });

import "server-only";
import { and, eq, isNotNull, isNull, lt } from "drizzle-orm";
import { after } from "next/server";
import { db, type Transaction } from "@/lib/db";
import { notifications } from "@/lib/db/schema";
import { logError } from "@/lib/error-log";
import { pushNotifications } from "./push";

const INSERT_BATCH = 500;

export type NewNotification = {
  // Penerima kabar.
  userId: string;
  // Jenis kabar, nilai KAPITAL bebas per fitur (maks. 30 karakter), misal
  // "USER_CREATED". Menentukan ikon di UI (lihat notification-visuals.tsx);
  // jenis yang belum terdaftar memakai ikon lonceng biasa.
  kind: string;
  title: string;
  body?: string | null;
  // Halaman tujuan di dalam aplikasi saat kabar diklik, misal "/users/<id>".
  href: string;
  // Diisi bila kabar ini hanya boleh dikirim sekali per penerima (maks. 80 karakter).
  dedupeKey?: string;
};

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 3)}...` : text);

// Menyimpan notifikasi lalu mengirimnya ke HP setelah respons selesai. Teks yang
// kepanjangan dipotong agar muat di kolom. Mengembalikan jumlah yang tersimpan.
// Hanya dari Server Action / Route Handler (memakai after()).
//
// - Tanpa `tx`: kegagalan menyimpan kabar TIDAK dilempar (hanya dicatat ke
//   Error Log), karena kabar yang gagal tidak boleh menggagalkan aksi utamanya.
// - Dengan `tx`: kabar ikut transaksi pemanggil, jadi kegagalannya dilempar
//   supaya seluruh transaksi di-rollback (transaksi PostgreSQL yang sudah
//   error memang tidak bisa dilanjutkan).
export async function createNotifications(items: NewNotification[], tx?: Transaction): Promise<number> {
  const values = items.map((item) => ({
    userId: item.userId,
    kind: item.kind,
    title: cut(item.title, 120),
    body: item.body ? cut(item.body, 300) : null,
    href: item.href,
    dedupeKey: item.dedupeKey ?? null,
  }));

  const ids: string[] = [];
  try {
    for (let start = 0; start < values.length; start += INSERT_BATCH) {
      const rows = await (tx ?? db)
        .insert(notifications)
        .values(values.slice(start, start + INSERT_BATCH))
        .onConflictDoNothing({ target: [notifications.userId, notifications.dedupeKey] })
        .returning({ id: notifications.id });
      ids.push(...rows.map((row) => row.id));
    }
  } catch (error) {
    if (tx) throw error;
    await logError(error, { source: "SERVER_ACTION", action: "simpan notifikasi" });
  }
  if (ids.length > 0) after(() => pushNotifications(ids));
  return ids.length;
}

export const createNotification = (item: NewNotification, tx?: Transaction) => createNotifications([item], tx);

// Menandai satu notifikasi milik `userId` sebagai sudah dibaca. Syarat userId
// mencegah user menandai kabar milik orang lain.
export async function markRead(userId: string, id: string) {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId), isNull(notifications.readAt)));
}

export async function markAllRead(userId: string) {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
}

// Menghapus (hard delete) semua notifikasi milik `userId` yang sudah dibaca.
export async function deleteReadNotifications(userId: string) {
  await db.delete(notifications).where(and(eq(notifications.userId, userId), isNotNull(notifications.readAt)));
}

// Retensi: yang sudah dibaca disimpan 14 hari, yang tidak pernah dibaca 60
// hari. Dipanggil cron harian app/api/cron/cleanup/route.ts.
const READ_RETENTION_DAYS = 14;
const UNREAD_RETENTION_DAYS = 60;

export async function purgeOldNotifications(now = new Date()) {
  const day = 24 * 60 * 60 * 1000;
  const read = await db
    .delete(notifications)
    .where(
      and(
        isNotNull(notifications.readAt),
        lt(notifications.readAt, new Date(now.getTime() - READ_RETENTION_DAYS * day)),
      ),
    )
    .returning({ id: notifications.id });
  const stale = await db
    .delete(notifications)
    .where(lt(notifications.createdAt, new Date(now.getTime() - UNREAD_RETENTION_DAYS * day)))
    .returning({ id: notifications.id });
  return { read: read.length, stale: stale.length };
}
