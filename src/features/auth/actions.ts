// Server Action akun: masuk, daftar, lupa/ganti password, keluar.
//
// "use server" membuat setiap fungsi di file ini bisa dipanggil dari browser
// (Next.js membuatkan endpoint POST di belakang layar). Artinya fungsi ini
// adalah PINTU PUBLIK: siapa pun bisa memanggilnya dengan data apa pun.
// Karena itu urutannya selalu: validasi → cek → baru ubah data.
//
// Halaman daftar dan lupa password TIDAK pernah memberi tahu apakah sebuah email
// sudah punya akun; jawabannya selalu sama dan rinciannya hanya dikirim lewat email.
//
// Daftar hanya butuh nama dan email. Password sementara dikirim ke email itu, dan
// wajib diganti saat pertama masuk (lib/auth/dal.ts mengunci halaman lain).
//
// Referensi:
// - node_modules/next/dist/docs/01-app/01-getting-started/07-mutating-data.md
// - node_modules/next/dist/docs/01-app/02-guides/authentication.md
// - https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html

"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { fieldError, invalid } from "@/lib/action-errors";
import { logAudit } from "@/lib/audit";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { createSession, destroySession, getSession, sessionExpiry } from "@/lib/auth/session";
import { db, isUniqueViolation } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { sendEmail } from "@/lib/email";
import { getClientIp } from "@/lib/request";
import { safePath, withNext } from "@/lib/safe-path";
import type { ActionResult } from "@/types/action-result";
import { consumeAuthToken, issueAuthToken } from "./auth-tokens";
import { resetPasswordEmail, tempPasswordEmail } from "./emails";
import { findUserCredentials, findUserForLogin } from "./queries";
import { checkKeyRateLimit, checkLoginRateLimit, recordLoginAttempt } from "./rate-limit";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  tokenSchema,
} from "./schemas";
import { extendSession, isSessionActive, revokeOtherSessionsOf, revokeSessionOf } from "./sessions";
import { startSession } from "./start-session";
import { createTempPassword, normalizeTempPassword, tempPasswordExpiry } from "./temp-password";

// ---------------------------------------------------------------------------
// Masuk
// ---------------------------------------------------------------------------

// retryAfterSeconds hanya ada saat kena rate limit: form mengunci tombol
// Masuk dan menampilkan hitungan mundur selama itu.
type LoginResult = ActionResult & { retryAfterSeconds?: number };

export async function login(_prevState: LoginResult | undefined, formData: FormData): Promise<LoginResult> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return invalid(parsed.error);

  const { email, password } = parsed.data;
  const next = safePath(formData.get("next"));
  const ip = await getClientIp();

  // Rate limit dicek SEBELUM bcrypt: selain menghambat penebakan, juga
  // menghemat CPU karena bcrypt sengaja dibuat lambat.
  const rateLimit = await checkLoginRateLimit(email, ip);
  if (rateLimit.limited) {
    return {
      success: false,
      message: `Terlalu banyak percobaan masuk. Coba lagi dalam ${rateLimit.retryAfterMinutes} menit.`,
      retryAfterSeconds: rateLimit.retryAfterSeconds,
    };
  }

  // Pesan error sengaja dibuat sama untuk "email tidak ada" dan "password
  // salah", supaya penyerang tidak bisa mengetahui email mana yang terdaftar.
  const user = await findUserForLogin(email);
  const tempExpiresAt = user?.tempPasswordExpiresAt ?? null;
  const passwordValid = await verifyPassword(
    tempExpiresAt ? normalizeTempPassword(password) : password,
    user?.passwordHash,
  );

  if (!user || !passwordValid) {
    await recordLoginAttempt(email, ip, false);
    if (user) await logFailedLogin(user, "WRONG_PASSWORD", ip);
    return fieldError("password", "Email atau password salah");
  }

  // Aman memberi tahu status akun di sini karena password sudah terbukti benar.
  if (!user.isActive) {
    await logFailedLogin(user, "INACTIVE", ip);
    return fieldError("email", "Akun Anda dinonaktifkan");
  }
  if (tempExpiresAt && tempExpiresAt.getTime() < Date.now()) {
    return fieldError(
      "password",
      "Password sementara sudah kedaluwarsa. Tekan Lupa password untuk membuat password Anda sendiri.",
    );
  }

  await recordLoginAttempt(email, ip, true);
  // Password sementara hanya ada di kotak masuknya, jadi email ini terbukti miliknya.
  if (!user.emailVerifiedAt) await markEmailVerified(user.id, ip);
  await startSession(user, {
    rememberMe: formData.get("rememberMe") === "1",
    method: tempExpiresAt ? "TEMP_PASSWORD" : "PASSWORD",
  });
  clearClientCache();

  // redirect() bekerja dengan melempar error khusus, jadi JANGAN letakkan di
  // dalam try/catch, nanti tertangkap dan tidak jalan.
  redirect(tempExpiresAt ? withNext("/change-password", next) : next);
}

// ---------------------------------------------------------------------------
// Daftar
// ---------------------------------------------------------------------------

// Halaman daftar dan lupa password memberi tahu apakah sebuah email terdaftar.
// Batas per IP menghambat orang yang mencoba banyak email untuk mencari tahu.
const CHECKS_PER_IP = 10;
const EMAIL_PER_ADDRESS = 3;

async function limitByIp(prefix: "daftar" | "reset", ip: string | null) {
  if (!ip) return null;
  const key = `${prefix}:${ip}`;
  const limit = await checkKeyRateLimit(key, CHECKS_PER_IP);
  if (limit.limited) return tooManyTries(limit.retryAfterMinutes);
  await recordLoginAttempt(key, null, false);
  return null;
}

const tooManyTries = (minutes: number) => ({
  success: false as const,
  message: `Terlalu banyak percobaan. Coba lagi dalam ${minutes} menit.`,
});

export async function register(
  _prevState: ActionResult<{ email: string }> | undefined,
  formData: FormData,
): Promise<ActionResult<{ email: string }>> {
  const parsed = registerSchema.safeParse({ fullName: formData.get("fullName"), email: formData.get("email") });
  if (!parsed.success) return invalid(parsed.error);

  const { fullName, email } = parsed.data;
  const next = safePath(formData.get("next"));
  const ip = await getClientIp();

  const limited = await limitByIp("daftar", ip);
  if (limited) return limited;

  const taken = fieldError("email", "Email ini sudah terdaftar. Silakan masuk, atau pakai Lupa password.");
  if (await findUserForLogin(email)) return taken;

  const password = createTempPassword();
  const created = await createUnverifiedUser(
    { fullName, email, passwordHash: await hashPassword(password), tempPasswordExpiresAt: tempPasswordExpiry() },
    ip,
  );
  // Didaftarkan di saat bersamaan oleh permintaan lain.
  if (!created) return taken;

  // Ditunggu, tidak seperti email lain: tanpa email ini pendaftar tidak bisa masuk.
  if (!(await sendEmail(tempPasswordEmail({ to: email, fullName, password, next })))) {
    return {
      success: false,
      message:
        "Akun sudah dibuat, tetapi email belum bisa dikirim. Beberapa saat lagi, pakai Lupa password untuk membuat password.",
    };
  }
  return { success: true, data: { email } };
}

type NewUser = { fullName: string; email: string; passwordHash: string; tempPasswordExpiresAt: Date };

// false bila emailnya sudah dipakai (kolom email unik di database).
async function createUnverifiedUser(values: NewUser, ip: string | null) {
  try {
    await db.transaction(async (tx) => {
      const [row] = await tx.insert(users).values(values).returning({ id: users.id });
      await logAudit(
        { userId: row.id, action: "USER_REGISTERED", entityName: "users", entityId: row.id, ipAddress: ip },
        tx,
      );
    });
    return true;
  } catch (error) {
    if (isUniqueViolation(error)) return false;
    throw error;
  }
}

async function markEmailVerified(userId: string, ip: string | null) {
  await db.transaction(async (tx) => {
    await tx.update(users).set({ emailVerifiedAt: new Date() }).where(eq(users.id, userId));
    await logAudit({ userId, action: "EMAIL_VERIFIED", entityName: "users", entityId: userId, ipAddress: ip }, tx);
  });
}

// ---------------------------------------------------------------------------
// Lupa password
// ---------------------------------------------------------------------------

export async function requestPasswordReset(
  _prevState: ActionResult<{ email: string }> | undefined,
  formData: FormData,
): Promise<ActionResult<{ email: string }>> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) return invalid(parsed.error);

  const { email } = parsed.data;
  const limited = await limitByIp("reset", await getClientIp());
  if (limited) return limited;

  const user = await findUserForLogin(email);
  if (!user) return fieldError("email", "Email ini belum terdaftar. Periksa lagi penulisannya.");
  if (!user.isActive) return fieldError("email", "Akun dengan email ini dinonaktifkan.");

  // Per alamat: agar tidak bisa dipakai membanjiri kotak masuk orang lain.
  const key = `reset:${email}`;
  const limit = await checkKeyRateLimit(key, EMAIL_PER_ADDRESS);
  if (limit.limited) return tooManyTries(limit.retryAfterMinutes);
  await recordLoginAttempt(key, null, false);

  const token = await issueAuthToken(user.id, "RESET_PASSWORD");
  if (!(await sendEmail(resetPasswordEmail({ to: user.email, fullName: user.fullName, token })))) {
    return { success: false, message: "Email belum bisa dikirim. Coba lagi beberapa saat lagi." };
  }
  return { success: true, data: { email } };
}

export async function resetPassword(_prevState: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse({
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return invalid(parsed.error);

  const token = tokenSchema.safeParse(formData.get("token"));
  const expired = { success: false as const, message: "Tautan sudah dipakai atau kedaluwarsa. Minta tautan baru." };
  if (!token.success) return expired;

  const passwordHash = await hashPassword(parsed.data.newPassword);
  const ip = await getClientIp();
  const done = await db.transaction(async (tx) => {
    const userId = await consumeAuthToken(token.data, "RESET_PASSWORD", tx);
    if (!userId) return false;
    await tx
      .update(users)
      .set({
        passwordHash,
        tempPasswordExpiresAt: null,
        // Tautannya diterima lewat email, jadi kepemilikan email ikut terbukti.
        emailVerifiedAt: sql`coalesce(${users.emailVerifiedAt}, now())`,
        sessionVersion: sql`${users.sessionVersion} + 1`,
      })
      .where(eq(users.id, userId));
    await revokeOtherSessionsOf(userId, null, "PASSWORD", tx);
    await logAudit({ userId, action: "PASSWORD_RESET", entityName: "users", entityId: userId, ipAddress: ip }, tx);
    return true;
  });
  if (!done) return expired;

  redirect("/login?reason=password-reset");
}

// ---------------------------------------------------------------------------
// Ganti password (sudah masuk)
// ---------------------------------------------------------------------------

export async function changePassword(_prevState: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const { account, session } = await requireFreshAccount();

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return invalid(parsed.error);

  const key = `sesi:${account.id}`;
  const limit = await checkKeyRateLimit(key);
  if (limit.limited) {
    return { success: false, message: `Terlalu banyak percobaan. Coba lagi dalam ${limit.retryAfterMinutes} menit.` };
  }

  // Password lama wajib benar. Tanpa ini, orang yang menemukan laptop dalam
  // keadaan login bisa mengambil alih akun dengan mengganti password.
  const { currentPassword, newPassword } = parsed.data;
  if (!(await verifyPassword(currentPassword, account.passwordHash))) {
    await recordLoginAttempt(key, null, false);
    return fieldError("currentPassword", "Password saat ini salah");
  }

  await saveOwnPassword(account, session, newPassword);
  return { success: true, data: undefined };
}

// Halaman /change-password: mengganti password sementara saat pertama masuk. Yang
// lama tidak ditanyakan lagi karena baru saja dipakai masuk.
export async function replaceTemporaryPassword(
  _prevState: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const { account, session } = await requireFreshAccount();
  const next = safePath(formData.get("next"));
  if (!account.tempPasswordExpiresAt) redirect(next);

  const parsed = resetPasswordSchema.safeParse({
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) return invalid(parsed.error);
  const { newPassword } = parsed.data;
  if (await verifyPassword(normalizeTempPassword(newPassword), account.passwordHash)) {
    return fieldError("newPassword", "Password baru harus berbeda dari password sementara");
  }

  await saveOwnPassword(account, session, newPassword);
  redirect(next);
}

type Account = NonNullable<Awaited<ReturnType<typeof findUserCredentials>>>;
type ActiveSession = { sessionId: string; rememberMe: boolean };

// Akun & sesi terbaru langsung dari database (lihat alasan findUserCredentials).
async function requireFreshAccount(): Promise<{ account: Account; session: ActiveSession }> {
  const { userId, sessionId, sessionVersion, rememberMe } = await getSession();
  const account = userId ? await findUserCredentials(userId) : undefined;
  if (
    !account ||
    !account.isActive ||
    account.sessionVersion !== sessionVersion ||
    !sessionId ||
    !(await isSessionActive(account.id, sessionId))
  ) {
    redirect("/login");
  }
  return { account, session: { sessionId, rememberMe } };
}

async function saveOwnPassword(account: Account, { sessionId, rememberMe }: ActiveSession, newPassword: string) {
  // sessionVersion dinaikkan → session di perangkat lain berakhir.
  const sessionVersion = account.sessionVersion + 1;
  const passwordHash = await hashPassword(newPassword);
  const expiresAt = sessionExpiry(rememberMe);
  const ip = await getClientIp();
  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ passwordHash, sessionVersion, tempPasswordExpiresAt: null })
      .where(eq(users.id, account.id));
    await revokeOtherSessionsOf(account.id, sessionId, "PASSWORD", tx);
    await extendSession(sessionId, expiresAt, tx);
    await logAudit(
      { userId: account.id, action: "PASSWORD_CHANGED", entityName: "users", entityId: account.id, ipAddress: ip },
      tx,
    );
  });

  // Perangkat ini tetap login dengan session versi baru.
  await createSession(account.id, sessionVersion, rememberMe, sessionId, expiresAt);
  clearClientCache();
}

// ---------------------------------------------------------------------------
// Keluar
// ---------------------------------------------------------------------------

// Hook use-logout.ts memuat ulang halaman penuh setelah ini, sehingga tidak ada
// sisa data user di memori browser (cacheComponents menyimpan halaman
// sebelumnya secara tersembunyi lewat React <Activity>). JANGAN memanggil
// redirect() di sini: promise-nya jadi ditolak dan pemuatan ulang itu terlewat.
export async function logout() {
  const { userId, sessionId } = await getSession();
  const account = userId ? await findUserCredentials(userId) : undefined;
  if (userId && sessionId) await revokeSessionOf(userId, sessionId, "LOGOUT");

  if (account) {
    await logAudit({
      userId: account.id,
      action: "LOGOUT",
      entityName: "users",
      entityId: account.id,
      ipAddress: await getClientIp(),
    });
  }

  await destroySession();
}

// ---------------------------------------------------------------------------
// Helper (tanpa `export` → bukan Server Action, tidak bisa dipanggil dari browser)
// ---------------------------------------------------------------------------

// Halaman yang sudah di-prefetch untuk user tersimpan di memori browser. Saat
// login, cache itu dibuang agar halaman milik user sebelumnya tidak ikut tampil.
function clearClientCache() {
  revalidatePath("/", "layout");
}

function logFailedLogin(account: { id: string }, reason: "WRONG_PASSWORD" | "INACTIVE", ip: string | null) {
  return logAudit({
    userId: null, // pelaku belum terautentikasi
    action: "LOGIN_FAILED",
    entityName: "users",
    entityId: account.id, // akun yang dicoba
    newValues: { reason },
    ipAddress: ip,
  });
}
