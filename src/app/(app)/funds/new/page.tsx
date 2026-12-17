// Halaman /funds/new: membuat dana titipan.

import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { FormSkeleton } from "@/components/page-skeletons";
import { FundForm } from "@/features/funds/components/fund-forms";
import { redirectIfReadOnly, requireHousehold } from "@/features/households/access";

export const metadata: Metadata = {
  title: "Buat dana titipan",
};

export default function NewFundPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <PageHeader title="Buat dana titipan" backHref="/funds" />
      <Suspense fallback={<FormSkeleton />}>
        <NewFundContent />
      </Suspense>
    </div>
  );
}

async function NewFundContent() {
  const { household } = await requireHousehold();
  redirectIfReadOnly(household);
  return (
    <Card>
      <CardContent>
        <FundForm defaultHolder={household.spouse} />
      </CardContent>
    </Card>
  );
}
