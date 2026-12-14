// Validasi pencatatan saldo bulanan.

import { z } from "zod";
import { parsePeriod } from "@/lib/periods";

const MAX_AMOUNT = 1_000_000_000_000_000; // Rp1 kuadriliun

const amount = z.number().int().min(0).max(MAX_AMOUNT).nullable();

export const saveBalancesSchema = z.object({
  period: z.string().transform((value, ctx) => {
    const period = parsePeriod(value);
    if (!period) {
      ctx.addIssue({ code: "custom", message: "Bulan tidak valid" });
      return z.NEVER;
    }
    return period;
  }),
  entries: z
    .array(
      z.object({
        accountId: z.string().min(1).max(36),
        amount, // null = tidak dicatat
        shown: amount, // angka yang tampil saat halaman dibuka
      }),
    )
    .min(1)
    .max(300),
});

export type SaveBalancesInput = z.input<typeof saveBalancesSchema>;
