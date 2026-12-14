// Hash & verifikasi password dengan bcrypt.
//
// Password TIDAK PERNAH disimpan apa adanya. Yang disimpan adalah hash satu
// arah: dari hash tidak bisa dikembalikan ke password asli. Saat login, password
// yang diketik di-hash ulang lalu dibandingkan (bcrypt.compare).
//
// Referensi:
// - node_modules/next/dist/docs/01-app/02-guides/authentication.md
//   (bagian "Sign-up and login functionality": contoh bcrypt.hash)
// - https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html

import "server-only";
import bcrypt from "bcryptjs";

// Cost factor: setiap +1 membuat hashing 2x lebih lama. 12 ≈ 200–300 ms,
// cukup lambat untuk menghambat brute force, cukup cepat untuk user.
const SALT_ROUNDS = 12;

export function hashPassword(plain: string) {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

// Hash palsu, dibuat sekali saat pertama dibutuhkan.
let dummyHash: Promise<string> | undefined;

// `hash` boleh kosong (user dengan email itu tidak ada, atau hanya memakai Google). Kita tetap menjalankan
// bcrypt.compare terhadap hash palsu supaya waktu respon sama. Kalau tidak,
// penyerang bisa menebak email mana yang terdaftar dari cepat/lambatnya respon
// (timing attack / user enumeration).
export async function verifyPassword(plain: string, hash: string | null | undefined) {
  if (!hash) {
    dummyHash ??= bcrypt.hash("dummy-password", SALT_ROUNDS);
    await bcrypt.compare(plain, await dummyHash);
    return false;
  }

  return bcrypt.compare(plain, hash);
}
