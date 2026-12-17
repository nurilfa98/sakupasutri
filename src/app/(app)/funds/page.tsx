// Halaman /funds: daftar kartu dana titipan, walau hanya ada satu. Kartu dibuka
// ke /funds/[id]; dana baru ditambah dari tombol di sini.

import { ChevronRightIcon, PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Money } from "@/components/money";
import { Button } from "@/components/ui/button";
import { DashboardSkeleton } from "@/components/page-skeletons";
import { Separator } from "@/components/ui/separator";
import { summarizeFunds } from "@/features/funds/ledger";
import { countViewersByFund, listFunds } from "@/features/funds/queries";
import { requireHousehold } from "@/features/households/access";
import { SPOUSE_LABELS } from "@/features/households/constants";

export const metadata: Metadata = {
  title: "Titipan",
};

const DESCRIPTION = "Uang milik keluarga yang Anda pegang, dicatat terpisah dari aset Anda.";

export default function FundsPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <FundsContent />
    </Suspense>
  );
}

async function FundsContent() {
  const { household } = await requireHousehold();
  const funds = await listFunds(household.id);
  // Masa aktif habis: data hanya bisa dilihat, jadi dana baru tidak bisa ditambah.
  const canCreate = !household.plan.isReadOnly;

  if (funds.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
        <PageHeader title="Dana titipan" description={DESCRIPTION} />
        <EmptyState
          title="Memegang uang milik keluarga?"
          description="Catat di sini supaya tidak tercampur dengan uang Anda. Keluarga bisa ikut memantau pemakaiannya tanpa melihat aset Anda."
          action={
            canCreate && (
              <Button size="lg" nativeButton={false} render={<Link href="/funds/new" />}>
                Buat dana titipan
              </Button>
            )
          }
        />
      </div>
    );
  }

  const ids = funds.map((fund) => fund.id);
  const [summaries, viewers] = await Promise.all([summarizeFunds(ids), countViewersByFund(ids)]);
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3">
      <PageHeader
        title="Dana titipan"
        description={DESCRIPTION}
        action={
          canCreate && (
            // HP memakai kartu "Tambah dana titipan" di akhir daftar; tombol ini untuk desktop.
            <Button className="hidden md:inline-flex" nativeButton={false} render={<Link href="/funds/new" />}>
              <PlusIcon />
              Tambah
            </Button>
          )
        }
      />
      <Separator />
      <ul className="grid gap-3 sm:grid-cols-3">
        {funds.map((fund) => {
          const summary = summaries.get(fund.id)!;
          const viewerCount = viewers.get(fund.id) ?? 0;
          const notes = [
            summary.outstanding > 0 && (
              <span key="loan">
                Dipinjam <Money value={summary.outstanding} />
              </span>
            ),
            viewerCount > 0 && <span key="viewers">{viewerCount} keluarga memantau</span>,
          ].filter(Boolean);
          return (
            <li key={fund.id}>
              <Link
                href={`/funds/${fund.id}`}
                className="flex h-full flex-col gap-3 rounded-2xl bg-trust-soft p-5 text-trust-soft-foreground transition duration-150 outline-none hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] active:brightness-95"
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate text-sm font-bold">{fund.name}</span>
                  <span className="flex shrink-0 items-center gap-1 text-xs font-semibold">
                    {SPOUSE_LABELS[fund.holder]}
                    <ChevronRightIcon className="size-4" />
                  </span>
                </span>
                <span className="flex flex-col">
                  <span className="text-xs">Sisa uang dipegang</span>
                  <Money value={summary.held} className="text-xl font-extrabold" />
                </span>
                {notes.length > 0 && (
                  <span className="mt-auto flex flex-wrap gap-x-3 border-t border-trust-soft-foreground/20 pt-3 text-xs">
                    {notes}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
        {canCreate && (
          <li className="md:hidden">
            <Link
              href="/funds/new"
              className="flex h-full min-h-24 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-trust-soft-foreground/30 p-5 text-sm font-semibold text-trust-soft-foreground transition duration-150 outline-none hover:bg-trust-soft focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] active:brightness-95"
            >
              <PlusIcon className="size-5" />
              Tambah dana titipan
            </Link>
          </li>
        )}
      </ul>
    </div>
  );
}
