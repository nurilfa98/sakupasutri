// Role AKUN di tingkat aplikasi. Jangan tertukar dengan peran di dalam data
// keuangan, yang diatur per Ruang Keluarga (features/households/access.ts):
// Pemilik, Anggota, dan Pengamat dana titipan.
//
// SUPERADMIN = admin platform, hanya SATU (dijaga index database): kelola akun,
// audit log, dan error log. Dibuat lewat terminal (pnpm db:create-superadmin).
// Admin platform TIDAK bisa melihat isi keuangan pengguna, dan tidak punya Ruang
// Keluarga sendiri. Untuk mencatat keuangan pribadi ia memakai akun lain.
// USER      = semua pengguna lain.
//
// File ini TIDAK memakai `server-only` karena Client Component juga boleh
// memakainya. Menyembunyikan tombol bukan pengaman; pengecekan sebenarnya tetap
// di server (lib/auth/dal.ts).
export const ROLES = ["SUPERADMIN", "USER"] as const;

export type Role = (typeof ROLES)[number];

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

// Nama role yang tampil di UI.
export const ROLE_LABELS: Record<Role, string> = {
  SUPERADMIN: "Superadmin",
  USER: "Pengguna",
};
