// GET /api/auth/google/callback: Google mengembalikan browser ke sini setelah
// user memilih akun. Penjelasan alur lengkap: lib/auth/google.ts.

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { signInWithGoogle } from "@/features/auth/google-sign-in";
import { startSession } from "@/features/auth/start-session";
import { exchangeGoogleCode, isGoogleEnabled, OAUTH_COOKIE, oauthCookieSchema } from "@/lib/auth/google";
import { logError } from "@/lib/error-log";
import { safePath } from "@/lib/safe-path";

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();
  const saved = readCookie(cookieStore.get(OAUTH_COOKIE)?.value);
  cookieStore.delete({ name: OAUTH_COOKIE, path: "/api/auth/google" });

  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  // User menekan "Batal" di Google: kembali ke halaman masuk tanpa pesan error.
  if (params.get("error") === "access_denied") redirect("/login");
  if (!isGoogleEnabled || !saved || !code || params.get("state") !== saved.state) redirect("/login?reason=google");

  const result = await exchangeGoogleCode(code, saved.codeVerifier)
    .then(signInWithGoogle)
    .catch(async (error: unknown) => {
      await logError(error, { source: "EXTERNAL", action: "login Google", userId: null });
      return { ok: false as const, reason: "google" };
    });
  if (!result.ok) redirect(`/login?reason=${result.reason}`);

  // Login Google dianggap "Ingat saya", seperti kebiasaan aplikasi lain.
  await startSession(result.user, { rememberMe: true, method: "GOOGLE" });
  redirect(safePath(saved.next));
}

function readCookie(value: string | undefined) {
  if (!value) return null;
  try {
    return oauthCookieSchema.parse(JSON.parse(value));
  } catch {
    return null;
  }
}
