// Skema validasi form masuk, daftar, lupa password, dan ganti password.
//
// Semua data dari browser dianggap tidak bisa dipercaya: atribut `required`
// atau `type="email"` di HTML bisa dilewati dengan mudah. Validasi yang
// sebenarnya terjadi di server dengan zod.
//
// Referensi:
// - node_modules/next/dist/docs/01-app/02-guides/forms.md (bagian "Form validation")
// - https://zod.dev

import { z } from "zod";

// trim + lowercase dulu, baru dicek formatnya. "  Budi@Mail.com " → "budi@mail.com"
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(100, "Email maksimal 100 karakter")
  .pipe(z.email("Format email tidak valid"));

export const fullNameSchema = z
  .string()
  .trim()
  .min(2, "Nama minimal 2 karakter")
  .max(100, "Nama maksimal 100 karakter");

export const loginSchema = z.object({
  email,
  // bcrypt hanya membaca 72 byte pertama, sisanya diabaikan diam-diam.
  password: z.string().min(1, "Password wajib diisi").max(72, "Password maksimal 72 karakter"),
});

// Minimal 8 karakter mengikuti rekomendasi OWASP/NIST: panjang lebih penting
// daripada aturan "wajib huruf besar + simbol" yang membuat orang menulis
// password di kertas.
export const newPasswordSchema = z
  .string()
  .min(8, "Password minimal 8 karakter")
  .max(72, "Password maksimal 72 karakter");

// Password-nya dibuat sistem dan dikirim ke email (temp-password.ts).
export const registerSchema = z.object({ fullName: fullNameSchema, email });

export const forgotPasswordSchema = z.object({ email });

export const tokenSchema = z.string().min(20).max(100);

const CONFIRM_MISMATCH = { path: ["confirmPassword"], message: "Konfirmasi password tidak sama" };

export const resetPasswordSchema = z
  .object({ newPassword: newPasswordSchema, confirmPassword: z.string() })
  .refine((data) => data.newPassword === data.confirmPassword, CONFIRM_MISMATCH);

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Password saat ini wajib diisi"),
    newPassword: newPasswordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, CONFIRM_MISMATCH)
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ["newPassword"],
    message: "Password baru harus berbeda dari password saat ini",
  });
