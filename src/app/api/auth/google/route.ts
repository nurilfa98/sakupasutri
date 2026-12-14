// GET /api/auth/google?next=/…: langkah pertama login Google. Menyimpan `state`
// (mencegah login palsu dari situs lain) dan `code_verifier` (PKCE) di cookie
// sementara, lalu mengarahkan browser ke halaman izin Google.
// Penjelasan alur lengkap: lib/auth/google.ts.

import { generateCodeVerifier, generateState } from "arctic";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { googleAuthorizationUrl, isGoogleEnabled, OAUTH_COOKIE, oauthCookieOptions } from "@/lib/auth/google";
import { safePath } from "@/lib/safe-path";

export async function GET(request: NextRequest) {
  if (!isGoogleEnabled) redirect("/login");

  const state = generateState();
  const codeVerifier = generateCodeVerifier();
  const next = safePath(request.nextUrl.searchParams.get("next"));
  (await cookies()).set(OAUTH_COOKIE, JSON.stringify({ state, codeVerifier, next }), oauthCookieOptions);
  redirect(googleAuthorizationUrl(state, codeVerifier).toString());
}
