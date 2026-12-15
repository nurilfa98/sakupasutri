// Pinjaman siap tampil (tanggal sudah diformat) untuk pengelola dan keluarga.

import "server-only";
import { formatDateOnly, zonedDateString } from "@/lib/dates";
import type { LoanView } from "./components/loan-card";
import type { Loan } from "./queries";

// Selisih hari kalender dari hari ini ke tanggal janji ("2026-12-24"): positif =
// belum jatuh tempo, 0 = hari ini, negatif = sudah lewat.
function daysUntil(date: string): number {
  const today = zonedDateString(new Date());
  return Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
}

export function toLoanView(loan: Loan): LoanView {
  const dueInDays = loan.dueDate ? daysUntil(loan.dueDate) : null;
  return {
    id: loan.id,
    borrowerName: loan.borrowerName,
    purpose: loan.purpose,
    amount: loan.amount,
    repaid: loan.repaid,
    remaining: loan.remaining,
    dateLabel: loan.loanDate && formatDateOnly(loan.loanDate),
    dueLabel: loan.dueDate && formatDateOnly(loan.dueDate),
    dueInDays,
    overdue: loan.remaining > 0 && dueInDays !== null && dueInDays < 0,
  };
}
