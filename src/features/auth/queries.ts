// Query database khusus fitur auth.
//
// Kedua fungsi di sini mengembalikan password_hash, jadi hanya boleh dipanggil
// dari Server Action auth. Jangan pernah mengirim hasilnya ke komponen.
//
// Referensi: node_modules/next/dist/docs/01-app/02-guides/data-security.md
// (bagian "Data Access Layer")

import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

const credentialColumns = {
  id: users.id,
  fullName: users.fullName,
  email: users.email,
  passwordHash: users.passwordHash,
  tempPasswordExpiresAt: users.tempPasswordExpiresAt,
  emailVerifiedAt: users.emailVerifiedAt,
  googleSubject: users.googleSubject,
  isActive: users.isActive,
  sessionVersion: users.sessionVersion,
};

// User nonaktif dan yang password sementaranya kedaluwarsa tetap ditemukan;
// keduanya dicek di Server Action setelah password terbukti benar.
export async function findUserForLogin(email: string) {
  const [user] = await db.select(credentialColumns).from(users).where(eq(users.email, email)).limit(1);

  return user;
}

// Dipakai saat ganti password. Sengaja TIDAK lewat getCurrentUser() di DAL:
// hasil getCurrentUser() di-cache selama satu request, sedangkan ganti password
// butuh hash dan session_version terbaru.
export async function findUserCredentials(userId: string) {
  const [user] = await db.select(credentialColumns).from(users).where(eq(users.id, userId)).limit(1);

  return user;
}
