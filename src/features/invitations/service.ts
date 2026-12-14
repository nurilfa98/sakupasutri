// Operasi pengamat dana titipan di luar Server Action.

import "server-only";
import { and, eq, isNull, lt, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { fundViewers } from "@/lib/db/schema";

const SEEN_INTERVAL_MS = 10 * 60 * 1000;

// "Terakhir melihat" yang tampil ke pengelola; ditulis paling sering sekali per 10
// menit. Tidak berpengaruh bila yang membuka halaman adalah pengelolanya sendiri.
export async function markFundSeen(fundId: string, userId: string) {
  await db
    .update(fundViewers)
    .set({ lastSeenAt: new Date() })
    .where(
      and(
        eq(fundViewers.entrustedFundId, fundId),
        eq(fundViewers.userId, userId),
        or(isNull(fundViewers.lastSeenAt), lt(fundViewers.lastSeenAt, new Date(Date.now() - SEEN_INTERVAL_MS))),
      ),
    );
}
