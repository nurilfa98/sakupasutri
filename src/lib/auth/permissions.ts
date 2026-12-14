// SATU-SATUNYA tempat untuk mengatur "role akun apa boleh melakukan apa" di
// tingkat aplikasi (kelola akun, audit log, error log).
//
// Kode di halaman dan Server Action TIDAK mengecek role secara langsung
// (`user.role === "SUPERADMIN"`), melainkan mengecek permission:
//
//     await requirePermission("user:manage");   // di server (lib/auth/dal.ts)
//     can(user, "audit:view")                    // untuk menampilkan/menyembunyikan UI
//
// Data keuangan SIAPA yang boleh dibuka tidak diatur di sini, melainkan lewat
// keanggotaan: features/households/access.ts. Di sini hanya ditentukan akun mana
// yang memakai pencatatan keuangan sama sekali ("finance:use").
//
// File ini tidak memakai `server-only` karena Client Component juga memakainya.
//
// Referensi:
// - node_modules/next/dist/docs/01-app/02-guides/authentication.md (bagian "Authorization")
// - https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html

import type { Role } from "./roles";

// Format penamaan: "<sumber-daya>:<aksi>".
export const PERMISSIONS = [
  "finance:use", // punya Ruang Keluarga atau memantau dana titipan
  "user:view", // melihat daftar & detail akun
  "user:manage", // nonaktifkan, aktifkan, hapus akun
  "audit:view", // melihat audit log keamanan akun
  "error-log:view", // melihat error log aplikasi
  "error-log:manage", // ubah status error log (selesai / abaikan)
] as const;

export type Permission = (typeof PERMISSIONS)[number];

// Admin platform hanya mengelola aplikasi: tanpa Ruang Keluarga, jadi juga tanpa
// masa coba dan langganan. Tampilannya pun berbeda (app/(app)/layout.tsx).
//
// `satisfies` memastikan setiap role terdaftar dan setiap permission valid.
const ROLE_PERMISSIONS = {
  SUPERADMIN: ["user:view", "user:manage", "audit:view", "error-log:view", "error-log:manage"],
  USER: ["finance:use"],
} satisfies Record<Role, readonly Permission[]>;

export type PermissionSubject = { role: Role };

export function can(user: PermissionSubject, permission: Permission) {
  return (ROLE_PERMISSIONS[user.role] as readonly Permission[]).includes(permission);
}
