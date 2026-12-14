// Validasi form akun aset.

import { z } from "zod";
import { ASSET_KINDS, OWNERSHIPS } from "./constants";

export const assetSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter").max(60, "Nama maksimal 60 karakter"),
  kind: z.enum(ASSET_KINDS, "Pilih jenis aset"),
  ownership: z.enum(OWNERSHIPS, "Pilih pemilik"),
  note: z
    .string()
    .trim()
    .max(200, "Catatan maksimal 200 karakter")
    .transform((value) => value || null),
});
