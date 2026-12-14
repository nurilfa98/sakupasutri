// Kabar ke keluarga besar saat ada catatan baru di dana yang mereka pantau.
// Sengaja tanpa nominal, keterangan, atau nama peminjam: kabar ini juga muncul di
// layar kunci HP. Rinciannya dibaca di halaman dana.

import "server-only";
import { and, eq, gt, isNull, notExists } from "drizzle-orm";
import { createNotifications } from "@/features/notifications/service";
import type { Transaction } from "@/lib/db";
import { fundViewers, notifications } from "@/lib/db/schema";

const TITLES = {
  IN: "Uang masuk baru",
  OUT: "Pengeluaran baru",
  LOAN: "Pinjaman baru",
  REPAYMENT: "Cicilan pinjaman masuk",
} as const;

// Beberapa catatan yang diisi berurutan cukup menjadi satu kabar.
const QUIET_MS = 60 * 60 * 1000;

export async function notifyViewers(tx: Transaction, fund: { id: string; name: string }, event: keyof typeof TITLES) {
  const title = `${TITLES[event]} di ${fund.name}`;
  const href = `/shared/${fund.id}`;
  const viewers = await tx
    .select({ userId: fundViewers.userId })
    .from(fundViewers)
    .where(
      and(
        eq(fundViewers.entrustedFundId, fund.id),
        notExists(
          tx
            .select({ id: notifications.id })
            .from(notifications)
            .where(
              and(
                eq(notifications.userId, fundViewers.userId),
                eq(notifications.href, href),
                eq(notifications.title, title),
                isNull(notifications.readAt),
                gt(notifications.createdAt, new Date(Date.now() - QUIET_MS)),
              ),
            ),
        ),
      ),
    );
  await createNotifications(
    viewers.map(({ userId }) => ({ userId, kind: "FUND", title, body: "Buka untuk melihat rinciannya.", href })),
    tx,
  );
}
