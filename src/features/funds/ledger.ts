// Perhitungan uang di Dana Titipan. Semua angka sisa dana di aplikasi berasal
// dari sini, supaya layar suami, istri, dan keluarga besar tidak mungkin berbeda.
//
//   dipegang = uang masuk − uang keluar − pinjaman + cicilan
//
// Pinjaman belum dianggap terpakai: uangnya masih milik keluarga, hanya sedang
// berada di peminjam.

import "server-only";
import { eq, inArray, sql, sum } from "drizzle-orm";
import { io } from "next/cache";
import type { Spouse } from "@/features/households/constants";
import { db, type Executor } from "@/lib/db";
import { entrustedFunds, fundLoans, fundTransactions, loanRepayments } from "@/lib/db/schema";

export type FundSummary = {
  received: number; // uang masuk
  spent: number; // uang keluar (tanpa pinjaman)
  lent: number; // total yang pernah dipinjamkan
  repaid: number; // total cicilan yang sudah kembali
  outstanding: number; // masih dipinjam
  held: number; // uang yang harus ada di tangan pengelola
};

const total = (value: string | null | undefined) => Number(value ?? 0);

export async function summarizeFunds(fundIds: string[], executor: Executor = db): Promise<Map<string, FundSummary>> {
  await io();
  if (fundIds.length === 0) return new Map();
  const [transactions, loans, repayments] = await Promise.all([
    executor
      .select({
        fundId: fundTransactions.entrustedFundId,
        direction: fundTransactions.direction,
        amount: sum(fundTransactions.amount),
      })
      .from(fundTransactions)
      .where(inArray(fundTransactions.entrustedFundId, fundIds))
      .groupBy(fundTransactions.entrustedFundId, fundTransactions.direction),
    executor
      .select({ fundId: fundLoans.entrustedFundId, amount: sum(fundLoans.amount) })
      .from(fundLoans)
      .where(inArray(fundLoans.entrustedFundId, fundIds))
      .groupBy(fundLoans.entrustedFundId),
    executor
      .select({ fundId: fundLoans.entrustedFundId, amount: sum(loanRepayments.amount) })
      .from(loanRepayments)
      .innerJoin(fundLoans, eq(fundLoans.id, loanRepayments.fundLoanId))
      .where(inArray(fundLoans.entrustedFundId, fundIds))
      .groupBy(fundLoans.entrustedFundId),
  ]);

  return new Map(
    fundIds.map((fundId) => {
      const ofDirection = (direction: string) =>
        total(transactions.find((row) => row.fundId === fundId && row.direction === direction)?.amount);
      const received = ofDirection("IN");
      const spent = ofDirection("OUT");
      const lent = total(loans.find((row) => row.fundId === fundId)?.amount);
      const repaid = total(repayments.find((row) => row.fundId === fundId)?.amount);
      const outstanding = lent - repaid;
      return [fundId, { received, spent, lent, repaid, outstanding, held: received - spent - outstanding }];
    }),
  );
}

export async function summarizeFund(fundId: string, executor: Executor = db): Promise<FundSummary> {
  return (await summarizeFunds([fundId], executor)).get(fundId)!;
}

// Perubahan uang titipan yang dipegang satu Ruang Keluarga, per tanggal. Tanggal
// null = data lama yang tidak bertanggal, dianggap terjadi sebelum semuanya.
export type FundMovement = { holder: Spouse; date: string | null; amount: number };

export async function listFundMovements(householdId: string): Promise<FundMovement[]> {
  await io();
  const ofHousehold = eq(entrustedFunds.householdId, householdId);
  const holder = entrustedFunds.holder;
  const [transactions, loans, repayments] = await Promise.all([
    db
      .select({
        holder,
        date: fundTransactions.transactionDate,
        amount: sql<string>`sum(case when ${fundTransactions.direction} = 'IN' then ${fundTransactions.amount} else -${fundTransactions.amount} end)`,
      })
      .from(fundTransactions)
      .innerJoin(entrustedFunds, eq(entrustedFunds.id, fundTransactions.entrustedFundId))
      .where(ofHousehold)
      .groupBy(holder, fundTransactions.transactionDate),
    db
      .select({ holder, date: fundLoans.loanDate, amount: sql<string>`-sum(${fundLoans.amount})` })
      .from(fundLoans)
      .innerJoin(entrustedFunds, eq(entrustedFunds.id, fundLoans.entrustedFundId))
      .where(ofHousehold)
      .groupBy(holder, fundLoans.loanDate),
    db
      .select({ holder, date: loanRepayments.repaymentDate, amount: sql<string>`sum(${loanRepayments.amount})` })
      .from(loanRepayments)
      .innerJoin(fundLoans, eq(fundLoans.id, loanRepayments.fundLoanId))
      .innerJoin(entrustedFunds, eq(entrustedFunds.id, fundLoans.entrustedFundId))
      .where(ofHousehold)
      .groupBy(holder, loanRepayments.repaymentDate),
  ]);
  return [...transactions, ...loans, ...repayments].map((row) => ({
    holder: row.holder as Spouse,
    date: row.date,
    amount: Number(row.amount),
  }));
}

// Titipan yang dipegang pada suatu tanggal (termasuk transaksi di tanggal itu).
export function heldAt(movements: FundMovement[], date: string, holder?: Spouse) {
  return movements
    .filter((movement) => (!holder || movement.holder === holder) && (movement.date === null || movement.date <= date))
    .reduce((sumSoFar, movement) => sumSoFar + movement.amount, 0);
}
