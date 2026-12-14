// Halaman /funds/[id]/history: riwayat perubahan dana titipan.

import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/page-skeletons";
import { ActivityList } from "@/features/activity/components/activity-list";
import { listFundActivity } from "@/features/activity/queries";
import { requireFundManager } from "@/features/households/access";

export const metadata: Metadata = {
  title: "Riwayat perubahan",
};

export default function FundHistoryPage({ params }: PageProps<"/funds/[id]/history">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <Suspense fallback={<PageSkeleton back />}>
        {params.then(({ id }) => (
          <FundHistoryContent id={id} />
        ))}
      </Suspense>
    </div>
  );
}

async function FundHistoryContent({ id }: { id: string }) {
  const { fund } = await requireFundManager(id);
  return (
    <>
      <PageHeader
        title="Riwayat perubahan"
        description="Keluarga yang memantau melihat riwayat yang sama."
        backHref={`/funds/${fund.id}`}
      />
      <ActivityList items={await listFundActivity(fund.id)} />
    </>
  );
}
