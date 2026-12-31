// Query Dana Titipan. Pemanggil wajib sudah memastikan user boleh membaca dana
// ini lewat features/households/access.ts (requireFundManager / requireFundReader).
// Tidak ada satu pun query di sini yang menyentuh tabel aset.

import "server-only";
import { and, asc, count, desc, eq, gte, inArray, isNull, lte, or, sql, sum, type AnyColumn } from "drizzle-orm";
import { io } from "next/cache";
import type { AssetKind, Ownership } from "@/features/assets/constants";
import type { Fund } from "@/features/households/access";
import type { Spouse } from "@/features/households/constants";
import { db, type Executor } from "@/lib/db";
import {
  assetAccounts,
  entrustedFunds,
  fundLoans,
  fundPlacements,
  fundTransactions,
  fundViewers,
  loanRepayments,
  users,
} from "@/lib/db/schema";
import { UNDATED_PERIOD, type FundCategory, type FundDirection } from "./constants";

export async function listFunds(householdId: string): Promise<Fund[]> {
  await io();
  const rows = await db
    .select({
      id: entrustedFunds.id,
      name: entrustedFunds.name,
      description: entrustedFunds.description,
      holder: entrustedFunds.holder,
      householdId: entrustedFunds.householdId,
    })
    .from(entrustedFunds)
    .where(eq(entrustedFunds.householdId, householdId))
    .orderBy(asc(entrustedFunds.createdAt));
  return rows.map((row) => ({ ...row, holder: row.holder as Spouse }));
}

export type FundTransaction = {
  id: string;
  direction: FundDirection;
  amount: number;
  transactionDate: string | null;
  description: string;
  category: FundCategory | null;
  counterparty: string | null;
  proofKey: string | null;
  proofType: string | null;
};

const transactionColumns = {
  id: fundTransactions.id,
  direction: fundTransactions.direction,
  amount: fundTransactions.amount,
  transactionDate: fundTransactions.transactionDate,
  description: fundTransactions.description,
  category: fundTransactions.category,
  counterparty: fundTransactions.counterparty,
  proofKey: fundTransactions.proofKey,
  proofType: fundTransactions.proofType,
};

// Kondisi tanggal untuk satu periode: satu tahun ("2026") atau data tanpa tanggal.
// Tanggal berupa teks "YYYY-MM-DD", jadi bisa dibandingkan langsung.
function inPeriod(column: AnyColumn, period: string | undefined) {
  if (!period) return undefined;
  if (period === UNDATED_PERIOD) return isNull(column);
  return and(gte(column, `${period}-01-01`), lte(column, `${period}-12-31`));
}

// Tahun-tahun yang punya catatan (terbaru dulu) dan apakah ada data tanpa tanggal,
// untuk pilihan tahun di daftar Catatan.
export async function listEntryPeriods(fundId: string): Promise<{ years: string[]; hasUndated: boolean }> {
  await io();
  const year = (column: AnyColumn) => sql<string | null>`to_char(${column}, 'YYYY')`;
  const [transactions, loans, repayments] = await Promise.all([
    db
      .selectDistinct({ year: year(fundTransactions.transactionDate) })
      .from(fundTransactions)
      .where(eq(fundTransactions.entrustedFundId, fundId)),
    db
      .selectDistinct({ year: year(fundLoans.loanDate) })
      .from(fundLoans)
      .where(eq(fundLoans.entrustedFundId, fundId)),
    db
      .selectDistinct({ year: year(loanRepayments.repaymentDate) })
      .from(loanRepayments)
      .innerJoin(fundLoans, eq(fundLoans.id, loanRepayments.fundLoanId))
      .where(eq(fundLoans.entrustedFundId, fundId)),
  ]);
  const found = new Set([...transactions, ...loans, ...repayments].map((row) => row.year));
  return {
    years: [...found].filter((value) => value !== null).sort((a, b) => b.localeCompare(a)),
    hasUndated: found.has(null),
  };
}

// Terbaru dulu. Data lama tanpa tanggal paling bawah, menurut urutan aslinya.
// `period` (tahun atau UNDATED_PERIOD) membatasi hasilnya; tanpa itu semua tahun.
export async function listTransactions(fundId: string, period?: string): Promise<FundTransaction[]> {
  await io();
  const rows = await db
    .select(transactionColumns)
    .from(fundTransactions)
    .where(and(eq(fundTransactions.entrustedFundId, fundId), inPeriod(fundTransactions.transactionDate, period)))
    .orderBy(
      sql`${fundTransactions.transactionDate} desc nulls last`,
      asc(fundTransactions.sortOrder),
      desc(fundTransactions.createdAt),
    );
  return rows as FundTransaction[];
}

export async function getTransaction(
  fundId: string,
  id: string,
  executor: Executor = db,
): Promise<FundTransaction | null> {
  await io();
  const [row] = await executor
    .select(transactionColumns)
    .from(fundTransactions)
    .where(and(eq(fundTransactions.id, id), eq(fundTransactions.entrustedFundId, fundId)))
    .limit(1);
  return (row as FundTransaction | undefined) ?? null;
}

export type Repayment = {
  id: string;
  fundLoanId: string;
  amount: number;
  repaymentDate: string;
  note: string | null;
  proofKey: string | null;
};

export type Loan = {
  id: string;
  borrowerName: string;
  amount: number;
  loanDate: string | null;
  purpose: string;
  dueDate: string | null;
  proofKey: string | null;
  proofType: string | null;
  repaid: number;
  remaining: number; // 0 = lunas
};

export async function listLoans(fundId: string, loanId?: string, executor: Executor = db): Promise<Loan[]> {
  await io();
  const rows = await executor
    .select({
      id: fundLoans.id,
      borrowerName: fundLoans.borrowerName,
      amount: fundLoans.amount,
      loanDate: fundLoans.loanDate,
      purpose: fundLoans.purpose,
      dueDate: fundLoans.dueDate,
      proofKey: fundLoans.proofKey,
      proofType: fundLoans.proofType,
      repaid: sum(loanRepayments.amount),
    })
    .from(fundLoans)
    .leftJoin(loanRepayments, eq(loanRepayments.fundLoanId, fundLoans.id))
    .where(and(eq(fundLoans.entrustedFundId, fundId), loanId ? eq(fundLoans.id, loanId) : undefined))
    .groupBy(fundLoans.id)
    .orderBy(sql`${fundLoans.loanDate} desc nulls last`, desc(fundLoans.createdAt));
  return rows.map((row) => {
    const repaid = Number(row.repaid ?? 0);
    return { ...row, repaid, remaining: row.amount - repaid };
  });
}

export async function getLoan(fundId: string, loanId: string, executor: Executor = db): Promise<Loan | null> {
  return (await listLoans(fundId, loanId, executor))[0] ?? null;
}

export async function listRepayments(loanIds: string[], period?: string): Promise<Repayment[]> {
  await io();
  if (loanIds.length === 0) return [];
  return db
    .select({
      id: loanRepayments.id,
      fundLoanId: loanRepayments.fundLoanId,
      amount: loanRepayments.amount,
      repaymentDate: loanRepayments.repaymentDate,
      note: loanRepayments.note,
      proofKey: loanRepayments.proofKey,
    })
    .from(loanRepayments)
    .where(and(inArray(loanRepayments.fundLoanId, loanIds), inPeriod(loanRepayments.repaymentDate, period)))
    .orderBy(desc(loanRepayments.repaymentDate), desc(loanRepayments.createdAt));
}

// Kunci file bukti beserta dananya, untuk app/api/proofs.
export const PROOF_KINDS = ["transaction", "loan", "repayment"] as const;
export type ProofKind = (typeof PROOF_KINDS)[number];

export async function findProof(
  kind: ProofKind,
  id: string,
): Promise<{ fundId: string; key: string | null; type: string | null } | null> {
  await io();
  if (kind === "repayment") {
    const [row] = await db
      .select({ fundId: fundLoans.entrustedFundId, key: loanRepayments.proofKey, type: loanRepayments.proofType })
      .from(loanRepayments)
      .innerJoin(fundLoans, eq(fundLoans.id, loanRepayments.fundLoanId))
      .where(eq(loanRepayments.id, id));
    return row ?? null;
  }
  const table = kind === "loan" ? fundLoans : fundTransactions;
  const [row] = await db
    .select({ fundId: table.entrustedFundId, key: table.proofKey, type: table.proofType })
    .from(table)
    .where(eq(table.id, id));
  return row ?? null;
}

// Nama orang yang memegang uangnya, untuk ditampilkan ke keluarga besar.
export async function countViewers(fundId: string): Promise<number> {
  await io();
  return db.$count(fundViewers, eq(fundViewers.entrustedFundId, fundId));
}

// Jumlah keluarga yang memantau, per dana (untuk kartu di daftar titipan).
export async function countViewersByFund(fundIds: string[]): Promise<Map<string, number>> {
  await io();
  if (fundIds.length === 0) return new Map();
  const rows = await db
    .select({ fundId: fundViewers.entrustedFundId, total: count() })
    .from(fundViewers)
    .where(inArray(fundViewers.entrustedFundId, fundIds))
    .groupBy(fundViewers.entrustedFundId);
  return new Map(rows.map((row) => [row.fundId, row.total]));
}

export async function getFundCreatorName(fundId: string): Promise<string | null> {
  await io();
  const [row] = await db
    .select({ fullName: users.fullName })
    .from(entrustedFunds)
    .innerJoin(users, eq(users.id, entrustedFunds.createdBy))
    .where(eq(entrustedFunds.id, fundId));
  return row?.fullName ?? null;
}

// ---------------------------------------------------------------------------
// Tempat penyimpanan (fund_placements): hanya untuk suami & istri. Memuat nama
// aset, jadi jangan dipakai di halaman keluarga besar.
// ---------------------------------------------------------------------------

export type PlacementTarget = {
  id: string;
  name: string;
  kind: AssetKind;
  ownership: Ownership;
  amount: number; // yang sekarang tercatat; 0 = belum ada
};

// Aset yang boleh menyimpan uang dana ini: milik pengelolanya atau bersama (aset
// pasangannya tidak). Aset yang sudah ditutup hanya tampil bila masih menyimpan titipan.
export async function listPlacementTargets(fund: Fund): Promise<PlacementTarget[]> {
  await io();
  const rows = await db
    .select({
      id: assetAccounts.id,
      name: assetAccounts.name,
      kind: assetAccounts.kind,
      ownership: assetAccounts.ownership,
      amount: fundPlacements.amount,
    })
    .from(assetAccounts)
    .leftJoin(
      fundPlacements,
      and(eq(fundPlacements.assetAccountId, assetAccounts.id), eq(fundPlacements.entrustedFundId, fund.id)),
    )
    .where(
      and(
        eq(assetAccounts.householdId, fund.householdId),
        inArray(assetAccounts.ownership, [fund.holder, "JOINT"]),
        or(eq(assetAccounts.isActive, true), sql`${fundPlacements.id} is not null`),
      ),
    )
    .orderBy(asc(assetAccounts.sortOrder), asc(assetAccounts.name));
  return rows.map((row) => ({
    ...row,
    kind: row.kind as AssetKind,
    ownership: row.ownership as Ownership,
    amount: row.amount ?? 0,
  }));
}

export async function countPlacements(fundId: string): Promise<number> {
  await io();
  return db.$count(fundPlacements, eq(fundPlacements.entrustedFundId, fundId));
}

// Semua penempatan di Ruang Keluarga ini, untuk membagi aset menjadi milik sendiri
// dan titipan.
export async function listHouseholdPlacements(householdId: string): Promise<{ assetId: string; amount: number }[]> {
  await io();
  return db
    .select({ assetId: fundPlacements.assetAccountId, amount: fundPlacements.amount })
    .from(fundPlacements)
    .innerJoin(entrustedFunds, eq(entrustedFunds.id, fundPlacements.entrustedFundId))
    .where(eq(entrustedFunds.householdId, householdId));
}
