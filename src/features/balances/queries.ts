// Saldo bulanan dan kekayaan bersih. Pemanggil wajib memakai householdId dari
// features/households/access.ts.
//
//   kekayaan bersih = total aset − uang titipan yang dipegang
//
// Titipan tiap bulan dihitung dari catatan Dana Titipan sampai akhir bulan itu (atau
// sampai hari ini bila bulannya masih berjalan; lihat entrustedCutoff). Pengecualiannya
// bulan lama hasil impor, yang angkanya tersimpan di balance_periods.entrusted_amount
// karena tanggal transaksinya tidak diketahui.

import "server-only";
import { and, asc, desc, eq, lt } from "drizzle-orm";
import { io } from "next/cache";
import type { AssetKind, Ownership } from "@/features/assets/constants";
import { heldAt, listFundMovements } from "@/features/funds/ledger";
import type { Spouse } from "@/features/households/constants";
import { zonedDateString } from "@/lib/dates";
import { db } from "@/lib/db";
import { assetAccounts, assetBalances, balancePeriods, entrustedFunds } from "@/lib/db/schema";
import { entrustedCutoff } from "@/lib/periods";

export type AccountBalance = {
  accountId: string;
  name: string;
  kind: AssetKind;
  ownership: Ownership;
  amount: number;
};

export type PeriodSummary = {
  period: string; // "2026-12-01"
  accounts: AccountBalance[];
  assets: number; // total aset, termasuk uang titipan yang tercampur di dalamnya
  entrusted: number; // bagian yang bukan milik sendiri
  net: number; // kekayaan bersih
  byOwnership: Record<Ownership, number>; // sudah dikurangi titipan yang dipegang orangnya
};

// Semua bulan yang pernah dicatat, dari yang paling lama.
export async function listPeriodSummaries(householdId: string): Promise<PeriodSummary[]> {
  await io();
  const [rows, movements, [firstFund]] = await Promise.all([
    db
      .select({
        period: balancePeriods.periodDate,
        entrustedAmount: balancePeriods.entrustedAmount,
        accountId: assetAccounts.id,
        name: assetAccounts.name,
        kind: assetAccounts.kind,
        ownership: assetAccounts.ownership,
        amount: assetBalances.amount,
      })
      .from(balancePeriods)
      .innerJoin(assetBalances, eq(assetBalances.balancePeriodId, balancePeriods.id))
      .innerJoin(assetAccounts, eq(assetAccounts.id, assetBalances.assetAccountId))
      .where(eq(balancePeriods.householdId, householdId))
      .orderBy(asc(balancePeriods.periodDate), asc(assetAccounts.sortOrder), asc(assetAccounts.name)),
    listFundMovements(householdId),
    // Pemegang untuk angka titipan hasil impor (satu total per bulan).
    db
      .select({ holder: entrustedFunds.holder })
      .from(entrustedFunds)
      .where(eq(entrustedFunds.householdId, householdId))
      .orderBy(asc(entrustedFunds.createdAt))
      .limit(1),
  ]);

  const today = zonedDateString(new Date());
  const groups = new Map<string, typeof rows>();
  for (const row of rows) groups.set(row.period, [...(groups.get(row.period) ?? []), row]);

  return [...groups].map(([period, group]) => {
    const accounts = group.map((row) => ({
      accountId: row.accountId,
      name: row.name,
      kind: row.kind as AssetKind,
      ownership: row.ownership as Ownership,
      amount: row.amount,
    }));
    const fixed = group[0].entrustedAmount;
    const entrustedOf = (holder: Spouse) =>
      fixed === null
        ? heldAt(movements, entrustedCutoff(period, today), holder)
        : (firstFund?.holder ?? "HUSBAND") === holder
          ? fixed
          : 0;
    const assetsOf = (ownership: Ownership) =>
      accounts.filter((account) => account.ownership === ownership).reduce((total, { amount }) => total + amount, 0);

    const byOwnership = {
      HUSBAND: assetsOf("HUSBAND") - entrustedOf("HUSBAND"),
      WIFE: assetsOf("WIFE") - entrustedOf("WIFE"),
      JOINT: assetsOf("JOINT"),
    };
    const assets = accounts.reduce((total, { amount }) => total + amount, 0);
    const entrusted = entrustedOf("HUSBAND") + entrustedOf("WIFE");
    return { period, accounts, assets, entrusted, net: assets - entrusted, byOwnership };
  });
}

export type BalanceEntry = {
  accountId: string;
  name: string;
  kind: AssetKind;
  ownership: Ownership;
  saved: number | null; // sudah tersimpan untuk bulan ini
  previous: number | null; // dari bulan tercatat sebelumnya
};

export type BalanceSheet = {
  entries: BalanceEntry[];
  previousPeriod: string | null;
  entrusted: Record<Spouse, number>;
  hasSaved: boolean;
};

// Isian halaman "Catat saldo" untuk satu bulan: semua akun aktif, plus akun yang
// sudah ditutup tetapi punya saldo di bulan itu.
export async function getBalanceSheet(householdId: string, period: string): Promise<BalanceSheet> {
  await io();
  const [accounts, [current], [previous], movements, [firstFund]] = await Promise.all([
    db
      .select()
      .from(assetAccounts)
      .where(eq(assetAccounts.householdId, householdId))
      .orderBy(asc(assetAccounts.sortOrder), asc(assetAccounts.name)),
    db
      .select({ id: balancePeriods.id, entrustedAmount: balancePeriods.entrustedAmount })
      .from(balancePeriods)
      .where(and(eq(balancePeriods.householdId, householdId), eq(balancePeriods.periodDate, period))),
    db
      .select({ id: balancePeriods.id, periodDate: balancePeriods.periodDate })
      .from(balancePeriods)
      .where(and(eq(balancePeriods.householdId, householdId), lt(balancePeriods.periodDate, period)))
      .orderBy(desc(balancePeriods.periodDate))
      .limit(1),
    listFundMovements(householdId),
    db
      .select({ holder: entrustedFunds.holder })
      .from(entrustedFunds)
      .where(eq(entrustedFunds.householdId, householdId))
      .orderBy(asc(entrustedFunds.createdAt))
      .limit(1),
  ]);

  const balancesOf = async (periodId: string | undefined) =>
    new Map(
      periodId
        ? (
            await db
              .select({ accountId: assetBalances.assetAccountId, amount: assetBalances.amount })
              .from(assetBalances)
              .where(eq(assetBalances.balancePeriodId, periodId))
          ).map((row) => [row.accountId, row.amount])
        : [],
    );
  const [saved, before] = await Promise.all([balancesOf(current?.id), balancesOf(previous?.id)]);

  const fixed = current?.entrustedAmount ?? null;
  const entrustedOf = (holder: Spouse) =>
    fixed === null
      ? heldAt(movements, entrustedCutoff(period, zonedDateString(new Date())), holder)
      : (firstFund?.holder ?? "HUSBAND") === holder
        ? fixed
        : 0;

  return {
    entries: accounts
      .filter((account) => account.isActive || saved.has(account.id))
      .map((account) => ({
        accountId: account.id,
        name: account.name,
        kind: account.kind as AssetKind,
        ownership: account.ownership as Ownership,
        saved: saved.get(account.id) ?? null,
        previous: before.get(account.id) ?? null,
      })),
    previousPeriod: previous?.periodDate ?? null,
    entrusted: { HUSBAND: entrustedOf("HUSBAND"), WIFE: entrustedOf("WIFE") },
    hasSaved: saved.size > 0,
  };
}
