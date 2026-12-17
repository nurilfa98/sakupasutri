// Halaman /funds/[id]/transactions/new?direction=IN|OUT: mencatat uang masuk/keluar.

import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { FormSkeleton, PageSkeleton } from "@/components/page-skeletons";
import { TransactionForm } from "@/features/funds/components/fund-forms";
import { redirectIfReadOnly, requireFundManager } from "@/features/households/access";
import { zonedDateString } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Catat uang titipan",
};

type Props = PageProps<"/funds/[id]/transactions/new">;

export default function NewTransactionPage(props: Props) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <Suspense
        fallback={
          <PageSkeleton back>
            <FormSkeleton fields={4} />
          </PageSkeleton>
        }
      >
        <NewTransactionContent {...props} />
      </Suspense>
    </div>
  );
}

async function NewTransactionContent({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { fund, household } = await requireFundManager(id);
  redirectIfReadOnly(household);
  const direction = query.direction === "IN" ? "IN" : "OUT";
  return (
    <>
      <PageHeader
        title={direction === "IN" ? "Uang masuk" : "Uang keluar"}
        description={fund.name}
        backHref={`/funds/${fund.id}`}
      />
      <Card>
        <CardContent>
          <TransactionForm fundId={fund.id} direction={direction} today={zonedDateString(new Date())} />
        </CardContent>
      </Card>
    </>
  );
}
