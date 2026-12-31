// Validasi form Dana Titipan (khusus server: membaca tanggal hari ini menurut
// zona waktu aplikasi).

import "server-only";
import { z } from "zod";
import { SPOUSES } from "@/features/households/constants";
import { zonedDateString } from "@/lib/dates";
import { FUND_CATEGORIES } from "./constants";

const MAX_AMOUNT = 1_000_000_000_000; // Rp1 triliun

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter`)
    .transform((value) => value || null);

const requiredText = (max: number, message: string) =>
  z.string().trim().min(2, message).max(max, `Maksimal ${max} karakter`);

const amount = z.coerce
  .number<string>("Isi jumlah uang")
  .int("Isi jumlah dalam rupiah bulat")
  .min(1, "Isi jumlah uang")
  .max(MAX_AMOUNT, "Jumlah terlalu besar");

// Catatan baru wajib bertanggal dan tidak boleh di masa depan.
const pastDate = z.iso
  .date("Pilih tanggal")
  .refine((value) => value <= zonedDateString(new Date()), "Tanggal tidak boleh lewat dari hari ini");

export const fundSchema = z.object({
  name: requiredText(60, "Nama minimal 2 karakter"),
  description: optionalText(200),
  holder: z.enum(SPOUSES, "Pilih siapa yang memegang uangnya"),
});

const transactionBase = {
  amount,
  transactionDate: pastDate,
  description: requiredText(150, "Isi keterangan singkat"),
  counterparty: optionalText(100),
};

export const transactionSchema = z.discriminatedUnion("direction", [
  z.object({ direction: z.literal("IN"), category: z.null(), ...transactionBase }),
  z.object({ direction: z.literal("OUT"), category: z.enum(FUND_CATEGORIES, "Pilih kategori"), ...transactionBase }),
]);

export const loanSchema = z
  .object({
    borrowerName: requiredText(100, "Isi nama peminjam"),
    amount,
    loanDate: pastDate,
    purpose: requiredText(150, "Isi untuk keperluan apa"),
    dueDate: z.union([z.literal(""), z.iso.date("Tanggal tidak valid")]).transform((value) => value || null),
  })
  .refine((loan) => !loan.dueDate || loan.dueDate >= loan.loanDate, {
    path: ["dueDate"],
    message: "Batas kembali tidak boleh sebelum tanggal pinjam",
  });

export const repaymentSchema = z.object({ amount, repaymentDate: pastDate, note: optionalText(150) });

export const idSchema = z.string().min(1).max(36);

// Isian "Disimpan di mana" dikirim sebagai placement:<id aset> = jumlah (PLACEMENT_PREFIX). Kosong = 0.
export const placementsSchema = z.record(
  z.string().max(60),
  z
    .string()
    .trim()
    .refine((value) => /^\d*$/.test(value), "Isi dengan rupiah bulat")
    .transform(Number)
    .pipe(z.number().max(MAX_AMOUNT, "Jumlah terlalu besar")),
);
