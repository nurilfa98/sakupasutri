// Halaman /funds/[id]/transactions/[transactionId]: mengubah atau menghapus catatan.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { FormSkeleton, PageSkeleton } from "@/components/page-skeletons";
import { DeleteTransaction } from "@/features/funds/components/delete-buttons";
import { TransactionForm } from "@/features/funds/components/fund-forms";
import { getTransaction } from "@/features/funds/queries";
import { requireFundManager } from "@/features/households/access";
import { zonedDateString } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Ubah catatan",
};

export default function TransactionPage({ params }: PageProps<"/funds/[id]/transactions/[transactionId]">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <Suspense
        fallback={
          <PageSkeleton back>
            <FormSkeleton fields={4} />
          </PageSkeleton>
        }
      >
        {params.then((ids) => (
          <TransactionContent {...ids} />
        ))}
      </Suspense>
    </div>
  );
}

async function TransactionContent({ id, transactionId }: { id: string; transactionId: string }) {
  const { fund } = await requireFundManager(id);
  const transaction = await getTransaction(fund.id, transactionId);
  if (!transaction) notFound();
  const { direction } = transaction;

  return (
    <>
      <PageHeader
        title={direction === "IN" ? "Ubah uang masuk" : "Ubah uang keluar"}
        description={fund.name}
        backHref={`/funds/${fund.id}`}
      />
      <Card>
        <CardContent>
          <TransactionForm
            fundId={fund.id}
            direction={direction}
            today={zonedDateString(new Date())}
            transaction={{
              id: transaction.id,
              amount: transaction.amount,
              transactionDate: transaction.transactionDate,
              description: transaction.description,
              category: transaction.category,
              counterparty: transaction.counterparty,
              proofHref: transaction.proofKey && `/api/proofs/transaction/${transaction.id}`,
            }}
          />
        </CardContent>
      </Card>
      <Card>
        <CardContent>
          <DeleteTransaction fundId={fund.id} id={transaction.id} title={transaction.description} />
        </CardContent>
      </Card>
    </>
  );
}
