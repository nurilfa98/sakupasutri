// Konstanta fitur aset yang dipakai server & browser (tanpa import server).
// Dibaca juga oleh lib/db/schema.ts (CHECK constraint), jadi nilai baru di sini
// perlu `pnpm db:generate`.

export const ASSET_KINDS = [
  "CASH_BANK",
  "E_WALLET",
  "DEPOSIT",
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
  DEPOSIT: "Deposito",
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

// Seberapa cepat aset bisa dipakai. Ditentukan dari jenisnya, bukan diisi per aset:
// - LIQUID  : cepat dipakai dan nilainya stabil
// - SEMI    : perlu dijual atau dicairkan dulu, nilainya bisa sedang turun
// - ILLIQUID: lama atau sulit diuangkan
export const LIQUIDITIES = ["LIQUID", "SEMI", "ILLIQUID"] as const;
export type Liquidity = (typeof LIQUIDITIES)[number];

export const LIQUIDITY_LABELS: Record<Liquidity, string> = {
  LIQUID: "Cair",
  SEMI: "Bisa dicairkan",
  ILLIQUID: "Tidak cair",
};

export const LIQUIDITY_DESCRIPTIONS: Record<Liquidity, string> = {
  LIQUID: "Kas, rekening bank, dompet digital, reksa dana pasar uang",
  SEMI: "Deposito, reksa dana lain, saham, emas",
  ILLIQUID: "Dana pensiun, properti, kendaraan, piutang, lainnya",
};

export const ASSET_KIND_LIQUIDITY: Record<AssetKind, Liquidity> = {
  CASH_BANK: "LIQUID",
  E_WALLET: "LIQUID",
  FUND_MONEY_MARKET: "LIQUID",
  DEPOSIT: "SEMI",
  FUND_BOND: "SEMI",
  FUND_MIXED: "SEMI",
  FUND_STOCK: "SEMI",
  STOCK: "SEMI",
  GOLD: "SEMI",
  PENSION: "ILLIQUID",
  PROPERTY: "ILLIQUID",
  VEHICLE: "ILLIQUID",
  RECEIVABLE: "ILLIQUID",
  OTHER: "ILLIQUID",
};

export const OWNERSHIPS = ["HUSBAND", "WIFE", "JOINT"] as const;
export type Ownership = (typeof OWNERSHIPS)[number];

// Aset hanya dikelola pemiliknya: suami menambah, mengubah, dan mengisi saldo aset suami,
// istri untuk aset istri, dan aset bersama boleh dikelola keduanya. Melihat tetap
// boleh semuanya.
export const canManageAsset = (spouse: "HUSBAND" | "WIFE", ownership: Ownership) =>
  ownership === "JOINT" || ownership === spouse;

// Pilihan "Milik" untuk orang ini, mis. suami → ["HUSBAND", "JOINT"].
export const manageableOwnerships = (spouse: "HUSBAND" | "WIFE") =>
  OWNERSHIPS.filter((ownership) => canManageAsset(spouse, ownership));

export const OWNERSHIP_LABELS: Record<Ownership, string> = {
  HUSBAND: "Suami",
  WIFE: "Istri",
  JOINT: "Bersama",
};
