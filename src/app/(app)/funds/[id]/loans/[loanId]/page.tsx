// Halaman /funds/[id]/loans/[loanId]: kemajuan pinjaman, catat cicilan, riwayat
// cicilan, ubah, dan hapus.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Money } from "@/components/money";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageSkeleton } from "@/components/page-skeletons";
import { DeleteLoan, DeleteRepayment } from "@/features/funds/components/delete-buttons";
import { LoanForm, RepaymentForm } from "@/features/funds/components/fund-forms";
import { LoanProgress } from "@/features/funds/components/loan-card";
import { summarizeFund } from "@/features/funds/ledger";
import { toLoanView } from "@/features/funds/loan-view";
import { getLoan, listRepayments } from "@/features/funds/queries";
import { requireFundManager } from "@/features/households/access";
import { formatDateOnly, zonedDateString } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Detail pinjaman",
};

export default function LoanPage({ params }: PageProps<"/funds/[id]/loans/[loanId]">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <Suspense fallback={<PageSkeleton back />}>
        {params.then((ids) => (
          <LoanContent {...ids} />
        ))}
      </Suspense>
    </div>
  );
}

async function LoanContent({ id, loanId }: { id: string; loanId: string }) {
  const { fund } = await requireFundManager(id);
  const loan = await getLoan(fund.id, loanId);
  if (!loan) notFound();
  const [repayments, { held }] = await Promise.all([listRepayments([loan.id]), summarizeFund(fund.id)]);
  const today = zonedDateString(new Date());

  return (
    <>
      <PageHeader title="Pinjaman" description={fund.name} backHref={`/funds/${fund.id}/loans`} />
      <Card>
        <CardContent>
          <LoanProgress loan={toLoanView(loan)} />
        </CardContent>
      </Card>

      {loan.remaining > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Catat cicilan</CardTitle>
          </CardHeader>
          <CardContent>
            <RepaymentForm fundId={fund.id} loanId={loan.id} remaining={loan.remaining} today={today} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Riwayat cicilan</CardTitle>
        </CardHeader>
        <CardContent>
          {repayments.length === 0 ? (
            <p className="text-sm text-muted-foreground">Belum ada yang dikembalikan.</p>
          ) : (
            <ul className="divide-y">
              {repayments.map((repayment) => (
                <li key={repayment.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 flex-1">
                    <Money value={repayment.amount} className="font-bold" />
                    <p className="text-sm text-muted-foreground">
                      {[formatDateOnly(repayment.repaymentDate), repayment.note].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  {repayment.proofKey && (
                    <a
                      href={`/api/proofs/repayment/${repayment.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-brand-soft-foreground hover:underline"
                    >
                      Lihat bukti
                    </a>
                  )}
                  <DeleteRepayment fundId={fund.id} loanId={loan.id} id={repayment.id} />
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <details className="rounded-2xl border bg-card">
        <summary className="cursor-pointer px-5 py-4 font-semibold">Ubah data pinjaman</summary>
        <div className="border-t p-5">
          <LoanForm
            fundId={fund.id}
            today={today}
            held={held}
            loan={{
              id: loan.id,
              borrowerName: loan.borrowerName,
              amount: loan.amount,
              loanDate: loan.loanDate,
              purpose: loan.purpose,
              dueDate: loan.dueDate,
              proofHref: loan.proofKey && `/api/proofs/loan/${loan.id}`,
            }}
          />
        </div>
      </details>

      {repayments.length === 0 && (
        <Card>
          <CardContent>
            <DeleteLoan fundId={fund.id} id={loan.id} borrowerName={loan.borrowerName} />
          </CardContent>
        </Card>
      )}
    </>
  );
}
