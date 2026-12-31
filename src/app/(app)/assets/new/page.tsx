// Halaman /assets/new: menambah akun aset.

import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { FormSkeleton } from "@/components/page-skeletons";
import { AssetForm } from "@/features/assets/components/asset-form";
import { manageableOwnerships } from "@/features/assets/constants";
import { redirectIfReadOnly, requireHousehold } from "@/features/households/access";

export const metadata: Metadata = {
  title: "Tambah aset",
};

export default function NewAssetPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <PageHeader title="Tambah aset" description="Rekening, reksa dana, emas, dan lainnya." backHref="/assets" />
      <Suspense fallback={<FormSkeleton />}>
        <NewAssetContent />
      </Suspense>
    </div>
  );
}

async function NewAssetContent() {
  const { household } = await requireHousehold();
  redirectIfReadOnly(household);
  return (
    <Card>
      <CardContent>
        <AssetForm defaultOwnership={household.spouse} ownerships={manageableOwnerships(household.spouse)} />
      </CardContent>
    </Card>
  );
}
