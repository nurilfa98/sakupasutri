// Email seputar akun: password sementara, reset password, dan pemberitahuan keamanan.
// Selalu dikirim ke email yang terdaftar di akun.

import "server-only";
import { PRODUCT_NAME } from "@/lib/brand";
import { formatDateTime } from "@/lib/dates";
import type { EmailMessage } from "@/lib/email";
import { appUrl, composeEmail } from "@/lib/email-layout";
import { withNext } from "@/lib/safe-path";
import { TEMP_PASSWORD_HOURS } from "./temp-password";

type Recipient = { to: string; fullName: string };

export function tempPasswordEmail(input: Recipient & { password: string; next: string }): EmailMessage {
  return composeEmail({
    to: input.to,
    subject: `Password sementara ${PRODUCT_NAME} Anda`,
    paragraphs: [
      `Halo ${input.fullName}, akun ${PRODUCT_NAME} Anda sudah dibuat.`,
      "Masuk dengan password sementara di bawah ini. Setelah masuk, Anda diminta membuat password sendiri.",
    ],
    rows: [
      ["Email", input.to],
      ["Password sementara", input.password],
    ],
    button: { label: "Masuk", href: appUrl(withNext("/login", input.next)) },
    notes: [
      `Password ini berlaku ${TEMP_PASSWORD_HOURS} jam. Bila sudah lewat, pakai Lupa password di halaman masuk.`,
      "Bukan Anda yang mendaftar? Abaikan email ini.",
    ],
  });
}

export function resetPasswordEmail(input: Recipient & { token: string }): EmailMessage {
  return composeEmail({
    to: input.to,
    subject: `Buat password baru ${PRODUCT_NAME}`,
    paragraphs: [
      `Halo ${input.fullName}, kami menerima permintaan untuk membuat password baru.`,
      "Tekan tombol di bawah untuk melanjutkan.",
    ],
    button: { label: "Buat password baru", href: appUrl(`/reset-password?token=${input.token}`) },
    notes: [
      "Tautan berlaku 1 jam dan hanya bisa dipakai sekali.",
      "Tidak merasa meminta? Abaikan email ini, password Anda tidak berubah.",
    ],
  });
}

// Login dari browser/perangkat yang belum pernah dipakai akun ini.
export function newDeviceEmail(
  input: Recipient & { device: string; location: string | null; ip: string | null; when: Date },
): EmailMessage {
  return composeEmail({
    to: input.to,
    subject: `Login baru ke akun ${PRODUCT_NAME} Anda`,
    paragraphs: [`Halo ${input.fullName}, akun Anda baru saja login dari perangkat yang belum dikenal.`],
    rows: [
      ["Perangkat", input.device],
      ["Lokasi (perkiraan)", input.location ?? "Tidak diketahui"],
      ["Alamat IP", input.ip ?? "Tidak diketahui"],
      ["Waktu", formatDateTime(input.when)],
    ],
    button: { label: "Periksa perangkat saya", href: appUrl("/account/security") },
    notes: [
      "Jika ini Anda, abaikan email ini. Jika bukan, keluarkan perangkat itu lalu ganti password Anda.",
      "Lokasi diperkirakan dari alamat IP sehingga bisa meleset, terutama di jaringan seluler.",
    ],
  });
}
