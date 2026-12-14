// Konstanta fitur aset yang dipakai server & browser (tanpa import server).
// Dibaca juga oleh lib/db/schema.ts (CHECK constraint), jadi nilai baru di sini
// perlu `pnpm db:generate`.

export const ASSET_KINDS = [
  "CASH_BANK",
  "E_WALLET",
  "FUND_MONEY_MARKET",
  "FUND_BOND",
  "FUND_MIXED",
  "FUND_STOCK",
  "STOCK",
  "GOLD",
  "PENSION",
  "PROPERTY",
  "VEHICLE",
  "RECEIVABLE",
  "OTHER",
] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];

export const ASSET_KIND_LABELS: Record<AssetKind, string> = {
  CASH_BANK: "Kas & rekening bank",
  E_WALLET: "Dompet digital",
  FUND_MONEY_MARKET: "Reksa dana pasar uang",
  FUND_BOND: "Reksa dana obligasi",
  FUND_MIXED: "Reksa dana campuran",
  FUND_STOCK: "Reksa dana saham",
  STOCK: "Saham",
  GOLD: "Emas",
  PENSION: "JHT / dana pensiun",
  PROPERTY: "Properti",
  VEHICLE: "Kendaraan",
  RECEIVABLE: "Piutang",
  OTHER: "Lainnya",
};

export const OWNERSHIPS = ["HUSBAND", "WIFE", "JOINT"] as const;
export type Ownership = (typeof OWNERSHIPS)[number];

export const OWNERSHIP_LABELS: Record<Ownership, string> = {
  HUSBAND: "Suami",
  WIFE: "Istri",
  JOINT: "Bersama",
};
