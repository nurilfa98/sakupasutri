// Password sementara untuk pendaftar baru: dibuat sistem, dikirim ke emailnya, dan
// wajib diganti saat pertama masuk.

import "server-only";
import { randomInt } from "node:crypto";

export const TEMP_PASSWORD_HOURS = 24;

// Tanpa huruf/angka yang mirip (I, L, O, 0, 1), karena sering diketik ulang dari HP lain.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const LENGTH = 12;

// "K7MP4XQR9TWD": sekitar 59 bit, jauh di luar jangkauan tebakan dengan rate limit login.
export function createTempPassword() {
  return Array.from({ length: LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
}

// Spasi yang ikut tersalin dan huruf kecil dimaafkan.
export const normalizeTempPassword = (value: string) => value.trim().toUpperCase();

export const tempPasswordExpiry = () => new Date(Date.now() + TEMP_PASSWORD_HOURS * 60 * 60 * 1000);
