// Halaman /funds/[id]/loans/new: mencatat pinjaman baru.

import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { FormSkeleton, PageSkeleton } from "@/components/page-skeletons";
import { LoanForm } from "@/features/funds/components/fund-forms";
import { summarizeFund } from "@/features/funds/ledger";
import { redirectIfReadOnly, requireFundManager } from "@/features/households/access";
import { zonedDateString } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Pinjaman baru",
};

export default function NewLoanPage({ params }: PageProps<"/funds/[id]/loans/new">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <Suspense
        fallback={
          <PageSkeleton back>
            <FormSkeleton />
          </PageSkeleton>
        }
      >
        {params.then(({ id }) => (
          <NewLoanContent id={id} />
        ))}
      </Suspense>
    </div>
  );
}

async function NewLoanContent({ id }: { id: string }) {
  const { fund, household } = await requireFundManager(id);
  redirectIfReadOnly(household);
  const { held } = await summarizeFund(fund.id);
  return (
    <>
      <PageHeader title="Pinjaman baru" description={fund.name} backHref={`/funds/${fund.id}/loans`} />
      <Card>
        <CardContent>
          <LoanForm fundId={fund.id} today={zonedDateString(new Date())} held={held} />
        </CardContent>
      </Card>
    </>
  );
}
