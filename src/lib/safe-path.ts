// Halaman tujuan setelah login (?next=/invite/...). Nilainya datang dari URL,
// jadi HANYA path di dalam aplikasi ini yang diterima. Tanpa pemeriksaan ini,
// penyerang bisa membuat tautan login yang berakhir di situs palsu (open redirect).

const BASE = "http://internal.invalid";

export function safePath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.length > 300) return "/";
  // "//situs.com" dan "/\situs.com" dibaca browser sebagai situs lain.
  if (/^\/[/\\]/.test(value) || /[\u0000-\u001f]/.test(value)) return "/";
  try {
    const url = new URL(value, BASE);
    return url.origin === BASE ? `${url.pathname}${url.search}` : "/";
  } catch {
    return "/";
  }
}

// "/login" + next → "/login?next=%2Finvite%2Fabc" (next dibuang bila hanya beranda).
export function withNext(path: string, next: string) {
  return next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`;
}
