// Validasi profil sendiri, hapus akun, dan filter daftar pengguna.

import { z } from "zod";
import { fullNameSchema } from "@/features/auth/schemas";
import { USER_STATUS, type UserStatus } from "./constants";

export const profileSchema = z.object({ fullName: fullNameSchema });

// id user yang dikirim dari browser (event handler) juga wajib divalidasi.
export const userIdSchema = z.string().min(1).max(36);

// Filter dari URL (/users?status=ACTIVE). Nilai tidak valid diabaikan.
export type UserFilters = { status?: UserStatus };

export function parseUserFilters(params: Record<string, string | string[] | undefined>): UserFilters {
  return { status: z.enum(USER_STATUS).safeParse(params.status).data };
}
