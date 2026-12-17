// Halaman /funds/[id]/settings: nama, keterangan, pemegang, dan hapus dana.

import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { FormSkeleton, PageSkeleton } from "@/components/page-skeletons";
import { DeleteFund } from "@/features/funds/components/delete-buttons";
import { FundForm } from "@/features/funds/components/fund-forms";
import { requireFundManager } from "@/features/households/access";

export const metadata: Metadata = {
  title: "Atur dana titipan",
};

export default function FundSettingsPage({ params }: PageProps<"/funds/[id]/settings">) {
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
          <FundSettingsContent id={id} />
        ))}
      </Suspense>
    </div>
  );
}

async function FundSettingsContent({ id }: { id: string }) {
  const { fund } = await requireFundManager(id);
  return (
    <>
      <PageHeader title="Atur dana titipan" description={fund.name} backHref={`/funds/${fund.id}`} />
      <Card>
        <CardContent>
          <FundForm
            fund={{ id: fund.id, name: fund.name, description: fund.description, holder: fund.holder }}
            defaultHolder={fund.holder}
          />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="flex flex-col gap-6">
          <DeleteFund fundId={fund.id} name={fund.name} />
        </CardContent>
      </Card>
    </>
  );
}
