// Token reset password (tabel auth_tokens). Sekali pakai dan
// berbatas waktu; token baru selalu mematikan token lama dengan tujuan sama.

import "server-only";
import { and, eq, gt, isNull, lt } from "drizzle-orm";
import { db, type Executor } from "@/lib/db";
import { authTokens } from "@/lib/db/schema";
import { createToken, hashToken } from "@/lib/tokens";

export type AuthTokenPurpose = "RESET_PASSWORD";

const HOUR_MS = 60 * 60 * 1000;
const LIFETIME_MS: Record<AuthTokenPurpose, number> = {
  RESET_PASSWORD: HOUR_MS,
};

const usable = (token: string, purpose: AuthTokenPurpose) =>
  and(
    eq(authTokens.tokenHash, hashToken(token)),
    eq(authTokens.purpose, purpose),
    isNull(authTokens.usedAt),
    gt(authTokens.expiresAt, new Date()),
  );

export async function issueAuthToken(userId: string, purpose: AuthTokenPurpose, executor: Executor = db) {
  const { token, tokenHash } = createToken();
  await cancelAuthTokens(userId, purpose, executor);
  await executor
    .insert(authTokens)
    .values({ userId, purpose, tokenHash, expiresAt: new Date(Date.now() + LIFETIME_MS[purpose]) });
  return token;
}

async function cancelAuthTokens(userId: string, purpose: AuthTokenPurpose, executor: Executor) {
  await executor
    .delete(authTokens)
    .where(and(eq(authTokens.userId, userId), eq(authTokens.purpose, purpose), isNull(authTokens.usedAt)));
}

// Memakai token. Pemeriksaan dan penandaan "sudah dipakai" dilakukan dalam satu
// UPDATE, sehingga dua klik bersamaan tidak bisa sama-sama berhasil.
export async function consumeAuthToken(token: string, purpose: AuthTokenPurpose, executor: Executor = db) {
  const [row] = await executor
    .update(authTokens)
    .set({ usedAt: new Date() })
    .where(usable(token, purpose))
    .returning({ userId: authTokens.userId });
  return row?.userId ?? null;
}

// Dipanggil cron harian app/api/cron/cleanup/route.ts.
export async function purgeOldAuthTokens(now = new Date()) {
  const rows = await db.delete(authTokens).where(lt(authTokens.expiresAt, now)).returning({ id: authTokens.id });
  return rows.length;
}
