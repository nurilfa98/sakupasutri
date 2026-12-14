// Bentuk kegagalan validasi yang seragam untuk semua Server Action.

import { z } from "zod";

export function invalid(error: z.ZodError) {
  return {
    success: false as const,
    message: "Periksa kembali isian Anda.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[]>,
  };
}

// Satu isian bermasalah karena aturan bisnis (bukan format), misal saldo tidak cukup.
export function fieldError(field: string, message: string) {
  return { success: false as const, message: "Periksa kembali isian Anda.", fieldErrors: { [field]: [message] } };
}
