// Validasi form undangan (pasangan atau pengamat dana titipan).

import { z } from "zod";

export const createInvitationSchema = z.object({
  inviteeName: z.string().trim().min(2, "Nama minimal 2 karakter").max(100, "Nama maksimal 100 karakter"),
  // Opsional: bila diisi, tautannya ikut dikirim lewat email.
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(100, "Email maksimal 100 karakter")
    .pipe(z.union([z.literal(""), z.email()], "Format email tidak valid")),
});

export const invitationTokenSchema = z.string().min(20).max(100);
