// Token acak sekali pakai untuk tautan (reset password,
// undangan). Token asli hanya ada di tautan; database menyimpan hash SHA-256-nya,
// sehingga orang yang bisa membaca database tetap tidak bisa memakai tautannya.
//
// SHA-256 biasa (bukan bcrypt) cukup di sini karena tokennya 32 byte acak, tidak
// mungkin ditebak seperti password buatan manusia.

import "server-only";
import { createHash, randomBytes } from "node:crypto";

export function createToken() {
  const token = randomBytes(32).toString("base64url");
  return { token, tokenHash: hashToken(token) };
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
