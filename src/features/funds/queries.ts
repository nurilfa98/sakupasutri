// Query Dana Titipan. Pemanggil wajib sudah memastikan user boleh membaca dana
// ini lewat features/households/access.ts (requireFundManager / requireFundReader).
// Tidak ada satu pun query di sini yang menyentuh tabel aset.

import "server-only";
import { and, asc, desc, eq, inArray, sql, sum } from "drizzle-orm";
import { io } from "next/cache";
import type { Fund } from "@/features/households/access";
import type { Spouse } from "@/features/households/constants";
import { db, type Executor } from "@/lib/db";
import { entrustedFunds, fundLoans, fundTransactions, fundViewers, loanRepayments, users } from "@/lib/db/schema";
import type { FundCategory, FundDirection } from "./constants";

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

// Terbaru dulu. Data lama tanpa tanggal paling bawah, menurut urutan aslinya.
export async function listTransactions(fundId: string): Promise<FundTransaction[]> {
  await io();
  const rows = await db
    .select(transactionColumns)
    .from(fundTransactions)
    .where(eq(fundTransactions.entrustedFundId, fundId))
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

export async function listRepayments(loanIds: string[]): Promise<Repayment[]> {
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
    .where(inArray(loanRepayments.fundLoanId, loanIds))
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

export async function getFundCreatorName(fundId: string): Promise<string | null> {
  await io();
  const [row] = await db
    .select({ fullName: users.fullName })
    .from(entrustedFunds)
    .innerJoin(users, eq(users.id, entrustedFunds.createdBy))
    .where(eq(entrustedFunds.id, fundId));
  return row?.fullName ?? null;
}
