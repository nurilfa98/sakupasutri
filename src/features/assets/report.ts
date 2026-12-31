// Hitungan "Perkembangan aset": per tahun, per pemilik, per jenis, dan
// dana cair vs tidak cair. Fungsi murni tanpa akses database, dipakai halaman
// /assets/report dan file Excel (features/subscriptions/exports.ts) sehingga
// angka keduanya selalu sama.

import type { PeriodSummary } from "@/features/balances/queries";
import {
  ASSET_KIND_LIQUIDITY,
  LIQUIDITIES,
  type AssetKind,
  type Liquidity,
  type Ownership,
} from "@/features/assets/constants";

// ---------------------------------------------------------------------------
// Per tahun
// ---------------------------------------------------------------------------

export type YearReport = {
  year: string;
  periods: PeriodSummary[]; // bulan-bulan tercatat di tahun ini
  base: PeriodSummary; // pembanding: bulan tercatat terakhir tahun sebelumnya, atau catatan pertama
  end: PeriodSummary; // bulan tercatat terakhir tahun ini
  entrusted: number;
  entrustedChange: number | null; // dana titipan akhir tahun − pembanding; minus = berkurang
  net: number;
  netChange: number | null;
  growth: number | null; // pecahan, 0.1 = naik 10%
  averagePerMonth: number | null;
  byOwnership: Record<Ownership, number>;
};

const monthNumber = ({ period }: PeriodSummary) => Number(period.slice(0, 4)) * 12 + Number(period.slice(5, 7));

// Dari tahun terbaru. `periods` urut dari yang paling lama.
export function buildYearReports(periods: PeriodSummary[]): YearReport[] {
  const years = [...new Set(periods.map(({ period }) => period.slice(0, 4)))].reverse();
  return years.map((year) => {
    const inYear = periods.filter(({ period }) => period.startsWith(year));
    const before = periods.filter(({ period }) => period.slice(0, 4) < year);
    const base = before.at(-1) ?? inYear[0];
    const end = inYear[inYear.length - 1];
    const months = monthNumber(end) - monthNumber(base);
    const netChange = end.net - base.net;
    return {
      year,
      periods: inYear,
      base,
      end,
      entrusted: end.entrusted,
      entrustedChange: months > 0 ? end.entrusted - base.entrusted : null,
      net: end.net,
      netChange: months > 0 ? netChange : null,
      growth: months > 0 && base.net > 0 ? netChange / base.net : null,
      averagePerMonth: months > 0 ? Math.round(netChange / months) : null,
      byOwnership: end.byOwnership,
    };
  });
}

// ---------------------------------------------------------------------------
// Per jenis
// ---------------------------------------------------------------------------

export type KindShare = { kind: AssetKind; amount: number; share: number };

export function buildKindShares(period: PeriodSummary): KindShare[] {
  const byKind = new Map<AssetKind, number>();
  for (const { kind, amount } of period.accounts) byKind.set(kind, (byKind.get(kind) ?? 0) + amount);
  return [...byKind]
    .sort((a, b) => b[1] - a[1])
    .map(([kind, amount]) => ({ kind, amount, share: period.assets > 0 ? amount / period.assets : 0 }));
}

// ---------------------------------------------------------------------------
// Dana cair vs tidak cair
// ---------------------------------------------------------------------------

export type LiquidityRow = {
  liquidity: Liquidity;
  total: number; // semua aset di kelompok ini
  entrusted: number; // bagian yang uang titipan
  own: number; // milik sendiri = total − titipan
};

export type LiquidityReport = {
  rows: LiquidityRow[];
  total: number;
  entrusted: number;
  own: number;
  hasPlacements: boolean;
  // Titipan yang tercatat di aset melebihi titipan yang dipegang bulan itu (perlu diperbarui).
  isOverPlaced: boolean;
  // Titipan lebih besar dari aset cair, jadi dana cair milik sendiri minus.
  isShort: boolean;
};

// Titipan yang tidak tercatat di aset mana pun dianggap ada di aset cair.
// Penempatan tidak punya riwayat, jadi hanya untuk satu bulan (yang terbaru).
export function buildLiquidity(
  period: PeriodSummary,
  placements: { assetId: string; amount: number }[],
): LiquidityReport {
  const totals: Record<Liquidity, number> = { LIQUID: 0, SEMI: 0, ILLIQUID: 0 };
  const accounts = new Map(period.accounts.map((account) => [account.accountId, account]));
  for (const { kind, amount } of period.accounts) totals[ASSET_KIND_LIQUIDITY[kind]] += amount;

  // Beberapa dana boleh menyimpan di aset yang sama; jumlahnya digabung, lalu dibatasi saldo asetnya.
  const perAsset = new Map<string, number>();
  for (const { assetId, amount } of placements) perAsset.set(assetId, (perAsset.get(assetId) ?? 0) + amount);
  const placed: Record<Liquidity, number> = { LIQUID: 0, SEMI: 0, ILLIQUID: 0 };
  for (const [assetId, amount] of perAsset) {
    const account = accounts.get(assetId);
    if (account) placed[ASSET_KIND_LIQUIDITY[account.kind]] += Math.min(amount, account.amount);
  }
  const placedTotal = placed.LIQUID + placed.SEMI + placed.ILLIQUID;

  // Bila yang tercatat melebihi titipan yang dipegang, dikecilkan sebanding.
  const isOverPlaced = placedTotal > period.entrusted;
  const scale = isOverPlaced ? period.entrusted / placedTotal : 1;
  const entrusted: Record<Liquidity, number> = {
    LIQUID: 0,
    SEMI: Math.round(placed.SEMI * scale),
    ILLIQUID: Math.round(placed.ILLIQUID * scale),
  };
  entrusted.LIQUID = period.entrusted - entrusted.SEMI - entrusted.ILLIQUID;

  const rows = LIQUIDITIES.map((liquidity) => ({
    liquidity,
    total: totals[liquidity],
    entrusted: entrusted[liquidity],
    own: totals[liquidity] - entrusted[liquidity],
  }));
  return {
    rows,
    total: period.assets,
    entrusted: period.entrusted,
    own: period.net,
    hasPlacements: placementsExist(perAsset),
    isOverPlaced,
    isShort: rows[0].own < 0,
  };
}

const placementsExist = (perAsset: Map<string, number>) => [...perAsset.values()].some((amount) => amount > 0);
