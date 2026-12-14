// Validasi form Ruang Keluarga.

import { z } from "zod";
import { SPOUSES } from "./constants";

const name = z.string().trim().min(2, "Nama minimal 2 karakter").max(60, "Nama maksimal 60 karakter");

export const createHouseholdSchema = z.object({ name, spouse: z.enum(SPOUSES, "Pilih suami atau istri") });
export const updateHouseholdSchema = z.object({ name });
