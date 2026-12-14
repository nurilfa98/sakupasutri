// Mencocokkan identitas Google dengan akun di aplikasi, atau membuat akun baru.
//
// 1. google_subject sudah dikenal           → akun itu.
// 2. email sama dengan akun yang sudah ada  → akun itu disambungkan ke Google.
// 3. selain itu                             → akun baru, langsung aktif.
//
// Pada langkah 2, password sementara yang belum diganti dihapus: pemiliknya sudah
// terbukti lewat Google, jadi tidak perlu lagi dipaksa membuat password.

import "server-only";
import { eq } from "drizzle-orm";
import { logAudit } from "@/lib/audit";
import type { GoogleIdentity } from "@/lib/auth/google";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { getClientIp } from "@/lib/request";

type SignedInUser = { id: string; email: string; fullName: string; sessionVersion: number };
type Result = { ok: true; user: SignedInUser } | { ok: false; reason: "google" | "inactive" };

const columns = {
  id: users.id,
  email: users.email,
  fullName: users.fullName,
  sessionVersion: users.sessionVersion,
  isActive: users.isActive,
  emailVerifiedAt: users.emailVerifiedAt,
  googleSubject: users.googleSubject,
  tempPasswordExpiresAt: users.tempPasswordExpiresAt,
};

export async function signInWithGoogle(identity: GoogleIdentity): Promise<Result> {
  const ip = await getClientIp();

  return db.transaction(async (tx): Promise<Result> => {
    const [known] = await tx.select(columns).from(users).where(eq(users.googleSubject, identity.subject)).limit(1);
    if (known) return known.isActive ? { ok: true, user: known } : { ok: false, reason: "inactive" };

    // Email yang tidak dijamin Google tidak boleh dipakai mengenali akun.
    if (!identity.emailVerified) return { ok: false, reason: "google" };

    const [existing] = await tx.select(columns).from(users).where(eq(users.email, identity.email)).for("update");
    if (existing) {
      if (!existing.isActive) return { ok: false, reason: "inactive" };
      // Sudah tersambung ke akun Google LAIN: jangan ditimpa diam-diam.
      if (existing.googleSubject) return { ok: false, reason: "google" };
      const hasOwnPassword = existing.emailVerifiedAt && !existing.tempPasswordExpiresAt;
      const [user] = await tx
        .update(users)
        .set({
          googleSubject: identity.subject,
          ...(hasOwnPassword
            ? {}
            : {
                emailVerifiedAt: existing.emailVerifiedAt ?? new Date(),
                passwordHash: null,
                tempPasswordExpiresAt: null,
                sessionVersion: existing.sessionVersion + 1,
              }),
        })
        .where(eq(users.id, existing.id))
        .returning(columns);
      await logAudit(
        { userId: user.id, action: "GOOGLE_LINKED", entityName: "users", entityId: user.id, ipAddress: ip },
        tx,
      );
      return { ok: true, user };
    }

    const [user] = await tx
      .insert(users)
      .values({
        fullName: identity.fullName,
        email: identity.email,
        googleSubject: identity.subject,
        emailVerifiedAt: new Date(),
      })
      .returning(columns);
    await logAudit(
      {
        userId: user.id,
        action: "USER_REGISTERED",
        entityName: "users",
        entityId: user.id,
        newValues: { method: "GOOGLE" },
        ipAddress: ip,
      },
      tx,
    );
    return { ok: true, user };
  });
}
