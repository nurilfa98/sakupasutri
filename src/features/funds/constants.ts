// Konstanta Dana Titipan yang dipakai server & browser (tanpa import server).
// Dibaca juga oleh lib/db/schema.ts (CHECK constraint), jadi nilai baru di sini
// perlu `pnpm db:generate`.

export const FUND_CATEGORIES = [
  "RENOVATION",
  "VEHICLE",
  "EDUCATION",
  "EVENT",
  "HEALTH",
  "AID",
  "DEBT",
  "OTHER",
] as const;
export type FundCategory = (typeof FUND_CATEGORIES)[number];

export const FUND_CATEGORY_LABELS: Record<FundCategory, string> = {
  RENOVATION: "Renovasi",
  VEHICLE: "Kendaraan",
  EDUCATION: "Pendidikan",
  EVENT: "Hajatan & acara",
  HEALTH: "Kesehatan",
  AID: "Bantuan",
  DEBT: "Utang",
  OTHER: "Lainnya",
};

export const FUND_DIRECTIONS = ["IN", "OUT"] as const;
export type FundDirection = (typeof FUND_DIRECTIONS)[number];

// Foto bukti: nota, kuitansi, atau bukti transfer. Batas 4 MB masih di bawah
// bodySizeLimit Server Action (5 MB, next.config.ts).
export const PROOF_MAX_BYTES = 4 * 1024 * 1024;
export const PROOF_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;
