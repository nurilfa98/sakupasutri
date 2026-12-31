// Kalimat dan label untuk riwayat perubahan. Daftar aksinya ada di
// lib/activity.ts; `satisfies` memastikan setiap aksi punya kalimat di sini.

import { ASSET_KIND_LABELS, OWNERSHIP_LABELS } from "@/features/assets/constants";
import { FUND_CATEGORY_LABELS } from "@/features/funds/constants";
import { SPOUSE_LABELS } from "@/features/households/constants";
import type { ActivityAction } from "@/lib/activity";

// Dibaca "<Nama> <kalimat>: <subject>".
export const ACTIVITY_LABELS = {
  HOUSEHOLD_CREATED: "membuat Ruang Keluarga",
  HOUSEHOLD_UPDATED: "mengganti nama Ruang Keluarga",
  MEMBER_INVITED: "mengundang pasangan",
  MEMBER_JOINED: "bergabung ke Ruang Keluarga",
  MEMBER_REMOVED: "mengeluarkan anggota",
  MEMBER_LEFT: "keluar karena akunnya dihapus",
  ASSET_CREATED: "menambah aset",
  ASSET_UPDATED: "mengubah aset",
  ASSET_CLOSED: "menutup aset",
  ASSET_REOPENED: "membuka lagi aset",
  ASSET_DELETED: "menghapus aset",
  BALANCE_SAVED: "mencatat saldo",
  FUND_CREATED: "membuat dana titipan",
  FUND_UPDATED: "mengubah data dana titipan",
  FUND_DELETED: "menghapus dana titipan",
  TRANSACTION_CREATED: "menambah catatan",
  TRANSACTION_UPDATED: "mengubah catatan",
  TRANSACTION_DELETED: "menghapus catatan",
  LOAN_CREATED: "mencatat pinjaman",
  LOAN_UPDATED: "mengubah pinjaman",
  LOAN_DELETED: "menghapus pinjaman",
  REPAYMENT_CREATED: "mencatat cicilan",
  REPAYMENT_DELETED: "menghapus cicilan",
  PLACEMENTS_SAVED: "mengatur tempat penyimpanan dana titipan",
  VIEWER_INVITED: "mengundang keluarga",
  VIEWER_JOINED: "mulai memantau",
  VIEWER_REMOVED: "mencabut akses",
} as const satisfies Record<ActivityAction, string>;

type Field = { label: string; format?: "MONEY" | "DATE" | Record<string, string> };

// Urutan di sini = urutan tampil. Field yang tidak terdaftar memakai nama aslinya
// dan diformat sebagai uang bila berupa angka (misal saldo per akun).
export const ACTIVITY_FIELDS: Record<string, Field> = {
  name: { label: "Nama" },
  description: { label: "Keterangan" },
  borrowerName: { label: "Peminjam" },
  direction: { label: "Jenis", format: { IN: "Uang masuk", OUT: "Uang keluar" } },
  amount: { label: "Jumlah", format: "MONEY" },
  transactionDate: { label: "Tanggal", format: "DATE" },
  loanDate: { label: "Tanggal pinjam", format: "DATE" },
  repaymentDate: { label: "Tanggal", format: "DATE" },
  dueDate: { label: "Janji dikembalikan", format: "DATE" },
  purpose: { label: "Untuk apa" },
  category: { label: "Kategori", format: FUND_CATEGORY_LABELS },
  counterparty: { label: "Pihak terkait" },
  holder: { label: "Dipegang", format: SPOUSE_LABELS },
  kind: { label: "Jenis", format: ASSET_KIND_LABELS },
  ownership: { label: "Milik", format: OWNERSHIP_LABELS },
  note: { label: "Catatan" },
  proof: { label: "Bukti" },
};
