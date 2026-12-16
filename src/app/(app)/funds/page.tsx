// Halaman /funds: daftar dana titipan. Bila hanya ada satu, langsung dibuka.

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Money } from "@/components/money";
import { Button } from "@/components/ui/button";
import { DashboardSkeleton } from "@/components/page-skeletons";
import { summarizeFunds } from "@/features/funds/ledger";
import { listFunds } from "@/features/funds/queries";
import { requireHousehold } from "@/features/households/access";
import { SPOUSE_LABELS } from "@/features/households/constants";

export const metadata: Metadata = {
  title: "Titipan",
};

export default function FundsPage() {
  return (
    // Skeleton sama dengan /funds/[id]: bila dananya hanya satu, halaman ini
    // langsung berpindah ke sana dan pengguna hanya melihat satu skeleton.
    <Suspense fallback={<DashboardSkeleton />}>
      <FundsContent />
    </Suspense>
  );
}

async function FundsContent() {
  const { household } = await requireHousehold();
  const funds = await listFunds(household.id);
  if (funds.length === 1) redirect(`/funds/${funds[0].id}`);
  const createButton = (
    <Button size="lg" nativeButton={false} render={<Link href="/funds/new" />}>
      Buat dana titipan
    </Button>
  );
  if (funds.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
        <PageHeader title="Dana titipan" />
        <EmptyState
          title="Memegang uang milik keluarga?"
          description="Catat di sini supaya tidak tercampur dengan uang Anda. Keluarga bisa ikut memantau pemakaiannya tanpa melihat aset Anda."
          action={createButton}
        />
      </div>
    );
  }

  const summaries = await summarizeFunds(funds.map((fund) => fund.id));
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <PageHeader title="Dana titipan" />
      <ul className="flex flex-col gap-3">
        {funds.map((fund) => (
          <li key={fund.id}>
            <Link
              href={`/funds/${fund.id}`}
              className="block rounded-2xl bg-trust-soft p-5 text-trust-soft-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="block text-sm font-bold">{fund.name}</span>
              <span className="block text-xs">Dipegang {SPOUSE_LABELS[fund.holder].toLowerCase()}</span>
              <Money value={summaries.get(fund.id)!.held} className="text-base font-extrabold" />
            </Link>
          </li>
        ))}
      </ul>
      {createButton}
    </div>
  );
}
