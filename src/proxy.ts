// Proxy (di Next.js 15 ke bawah bernama middleware.ts) berjalan SEBELUM
// halaman dirender, untuk setiap request yang cocok dengan `matcher`.
//
// Tugasnya di sini hanya "pemeriksaan optimis": ada cookie session yang
// valid atau tidak? Kalau tidak, langsung arahkan ke /login tanpa perlu
// merender halaman. Proxy SENGAJA tidak mengakses database, karena berjalan
// di setiap request termasuk prefetch, sehingga harus cepat.
//
// Proxy BUKAN pengaman utama. Pengecekan sebenarnya (user masih aktif? role
// cocok?) tetap di lib/auth/dal.ts, dan setiap Server Action wajib memanggilnya.
//
// Referensi:
// - node_modules/next/dist/docs/01-app/01-getting-started/16-proxy.md
// - node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md
//   (bagian "Matcher", "Negative matching", "Execution order")
// - node_modules/next/dist/docs/01-app/02-guides/authentication.md
//   (bagian "Optimistic checks with Proxy")

import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/session";

// Halaman yang boleh dibuka tanpa login. Selain ini, semua wajib login.
const PUBLIC_ROUTES = ["/login", "/register", "/forgot-password", "/reset-password"];
// Awalan path publik yang tidak membawa cookie (webhook, cron, dst.). Amankan di
// route-nya sendiri: /api/cron/ memakai CRON_SECRET, /api/auth/google/ memakai
// state & PKCE, /invite/ hanya menampilkan undangan bila token-nya cocok.
const PUBLIC_PREFIXES = ["/api/cron/", "/api/auth/google", "/invite/"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (PUBLIC_ROUTES.includes(pathname) || PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) {
    return NextResponse.next();
  }

  // Hanya membuka enkripsi cookie, tanpa query database.
  const { userId } = await getSession();

  if (!userId) {
    // Setelah login, user dikembalikan ke halaman yang tadi dibuka.
    const url = new URL("/login", request.url);
    if (pathname !== "/" && request.method === "GET" && !pathname.startsWith("/api/")) {
      url.searchParams.set("next", pathname);
    }
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

// Kenapa user yang sudah login TIDAK dialihkan dari /login ke beranda?
// Cookie bisa saja masih valid padahal user sudah dinonaktifkan. DAL akan
// mengirimnya ke /login; kalau proxy mengirimnya balik ke beranda, terjadi
// redirect loop tanpa akhir. Proxy tidak bisa membedakan kasus ini karena
// tidak mengecek database.

export const config = {
  // Jalankan proxy untuk semua path KECUALI file statis & gambar.
  // Tanpa ini, CSS/JS/gambar halaman login ikut diblokir.
  // manifest.webmanifest (src/app/manifest.ts) diambil browser tanpa cookie,
  // jadi juga harus lolos agar aplikasi bisa dipasang ke layar utama HP.
  // sw.js (public/sw.js) diperiksa ulang browser walau sesi sudah habis.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
