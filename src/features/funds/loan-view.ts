// Pinjaman siap tampil (tanggal sudah diformat) untuk pengelola dan keluarga.

import "server-only";
import { formatDateOnly, zonedDateString } from "@/lib/dates";
import type { LoanView } from "./components/loan-card";
import type { Loan } from "./queries";

export function toLoanView(loan: Loan): LoanView {
  return {
    id: loan.id,
    borrowerName: loan.borrowerName,
    purpose: loan.purpose,
    amount: loan.amount,
    repaid: loan.repaid,
    remaining: loan.remaining,
    dateLabel: loan.loanDate && formatDateOnly(loan.loanDate),
    dueLabel: loan.dueDate && formatDateOnly(loan.dueDate),
    overdue: loan.remaining > 0 && !!loan.dueDate && loan.dueDate < zonedDateString(new Date()),
  };
}
