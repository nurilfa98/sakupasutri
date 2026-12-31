// Query akun aset. Pemanggil wajib memakai householdId dari
// features/households/access.ts.

import "server-only";
import { and, asc, desc, eq } from "drizzle-orm";
import { io } from "next/cache";
import { db } from "@/lib/db";
import type { Spouse } from "@/features/households/constants";
import { assetAccounts, assetBalances, balancePeriods, entrustedFunds, fundPlacements } from "@/lib/db/schema";
import type { AssetKind, Ownership } from "./constants";

export type AssetAccount = {
  id: string;
  name: string;
  kind: AssetKind;
  ownership: Ownership;
  note: string | null;
  isActive: boolean;
};

const columns = {
  id: assetAccounts.id,
  name: assetAccounts.name,
  kind: assetAccounts.kind,
  ownership: assetAccounts.ownership,
  note: assetAccounts.note,
  isActive: assetAccounts.isActive,
};

type Row = Omit<AssetAccount, "kind" | "ownership"> & { kind: string; ownership: string };
// Isinya dijaga CHECK constraint di database.
const toAccount = (row: Row) => row as AssetAccount;

export async function listAssets(householdId: string): Promise<AssetAccount[]> {
  await io();
  const rows = await db
    .select(columns)
    .from(assetAccounts)
    .where(eq(assetAccounts.householdId, householdId))
    .orderBy(desc(assetAccounts.isActive), asc(assetAccounts.sortOrder), asc(assetAccounts.name));
  return rows.map(toAccount);
}

export async function getAsset(householdId: string, id: string): Promise<AssetAccount | null> {
  await io();
  const [row] = await db
    .select(columns)
    .from(assetAccounts)
    .where(and(eq(assetAccounts.id, id), eq(assetAccounts.householdId, householdId)))
    .limit(1);
  return row ? toAccount(row) : null;
}

// Saldo satu akun dari bulan terbaru.
export async function listAssetHistory(accountId: string): Promise<{ period: string; amount: number }[]> {
  await io();
  return db
    .select({ period: balancePeriods.periodDate, amount: assetBalances.amount })
    .from(assetBalances)
    .innerJoin(balancePeriods, eq(balancePeriods.id, assetBalances.balancePeriodId))
    .where(eq(assetBalances.assetAccountId, accountId))
    .orderBy(desc(balancePeriods.periodDate));
}

// Siapa yang memegang dana titipan yang uangnya disimpan di aset ini. Kosong = aset
// ini tidak menyimpan titipan.
export async function listPlacementHolders(assetId: string): Promise<Spouse[]> {
  await io();
  const rows = await db
    .selectDistinct({ holder: entrustedFunds.holder })
    .from(fundPlacements)
    .innerJoin(entrustedFunds, eq(entrustedFunds.id, fundPlacements.entrustedFundId))
    .where(eq(fundPlacements.assetAccountId, assetId));
  return rows.map((row) => row.holder as Spouse);
}
