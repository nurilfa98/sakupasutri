// Login dengan Google (OAuth 2.0 + OpenID Connect, authorization code + PKCE).
//
// Alurnya:
// 1. GET /api/auth/google          → buat `state` & `code_verifier`, simpan di
//    cookie sementara, lalu arahkan browser ke halaman izin Google.
// 2. Google mengembalikan browser ke /api/auth/google/callback?code=…&state=…
// 3. Server menukar `code` dengan ID token, membaca identitasnya, lalu membuat
//    sesi biasa (sama persis dengan login email).
//
// Aplikasi hanya meminta openid, email, dan profile: tidak membaca Gmail, Drive,
// atau data Google lain, dan token Google tidak disimpan.
//
// Referensi:
// - https://arcticjs.dev/providers/google
// - https://developers.google.com/identity/openid-connect/openid-connect

import "server-only";
import { decodeIdToken, Google } from "arctic";
import { z } from "zod";
import { COOKIE_PREFIX } from "@/lib/brand";
import { env } from "@/lib/env";

export const isGoogleEnabled = !!env.GOOGLE_CLIENT_ID && !!env.GOOGLE_CLIENT_SECRET;

const CALLBACK_PATH = "/api/auth/google/callback";
const SCOPES = ["openid", "email", "profile"];

export const OAUTH_COOKIE = `${COOKIE_PREFIX}_oauth`;
export const oauthCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax", // harus ikut terkirim saat Google mengarahkan kembali
  path: "/api/auth/google",
  maxAge: 10 * 60,
} as const;

export const oauthCookieSchema = z.object({ state: z.string(), codeVerifier: z.string(), next: z.string() });

function client() {
  return new Google(
    env.GOOGLE_CLIENT_ID!,
    env.GOOGLE_CLIENT_SECRET!,
    new URL(CALLBACK_PATH, env.NEXT_PUBLIC_APP_URL).toString(),
  );
}

export function googleAuthorizationUrl(state: string, codeVerifier: string) {
  const url = client().createAuthorizationURL(state, codeVerifier, SCOPES);
  // Selalu tampilkan pilihan akun, karena satu HP sering punya beberapa akun Google.
  url.searchParams.set("prompt", "select_account");
  return url;
}

const claimsSchema = z.object({
  iss: z.enum(["https://accounts.google.com", "accounts.google.com"]),
  aud: z.string(),
  exp: z.number(),
  sub: z.string().min(1).max(255),
  email: z.string().trim().toLowerCase().max(100).pipe(z.email()),
  email_verified: z.union([z.boolean(), z.literal("true"), z.literal("false")]),
  name: z.string().optional(),
});

export type GoogleIdentity = { subject: string; email: string; emailVerified: boolean; fullName: string };

// Menukar `code` dengan identitas. Tanda tangan ID token tidak perlu dicek ulang
// karena diterima langsung dari server Google lewat HTTPS (OpenID Connect Core
// 3.1.3.7 butir 6), tetapi penerbit, tujuan, dan masa berlakunya tetap dicek.
export async function exchangeGoogleCode(code: string, codeVerifier: string): Promise<GoogleIdentity> {
  const tokens = await client().validateAuthorizationCode(code, codeVerifier);
  const claims = claimsSchema.parse(decodeIdToken(tokens.idToken()));
  if (claims.aud !== env.GOOGLE_CLIENT_ID) throw new Error("ID token Google untuk aplikasi lain");
  if (claims.exp * 1000 < Date.now()) throw new Error("ID token Google sudah kedaluwarsa");
  return {
    subject: claims.sub,
    email: claims.email,
    emailVerified: claims.email_verified === true || claims.email_verified === "true",
    fullName: (claims.name?.trim() || claims.email.split("@")[0]).slice(0, 100),
  };
}
