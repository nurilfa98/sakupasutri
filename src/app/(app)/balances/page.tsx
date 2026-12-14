// Halaman /balances: mencatat saldo semua akun per tanggal 1, satu bulan sekali.
// ?month=2026-11 membuka bulan lain (melihat atau memperbaiki).

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/page-skeletons";
import { BalanceForm } from "@/features/balances/components/balance-form";
import { MonthSelect } from "@/features/balances/components/month-select";
import { getBalanceSheet } from "@/features/balances/queries";
import { redirectIfReadOnly, requireHousehold } from "@/features/households/access";
import { zonedDateString } from "@/lib/dates";
import { formatPeriod, parsePeriod, periodMonth } from "@/lib/periods";

export const metadata: Metadata = {
  title: "Catat saldo",
};

export default function BalancesPage({ searchParams }: PageProps<"/balances">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <Suspense fallback={<PageSkeleton />}>
        {/* key: ganti bulan menampilkan skeleton lagi, bukan menahan bulan lama. */}
        {searchParams.then(({ month }) => (
          <Suspense key={String(month)} fallback={<PageSkeleton />}>
            <BalancesContent month={month} />
          </Suspense>
        ))}
      </Suspense>
    </div>
  );
}

async function BalancesContent({ month }: { month: string | string[] | undefined }) {
  const { household } = await requireHousehold();
  redirectIfReadOnly(household);
  const thisPeriod = parsePeriod(zonedDateString(new Date()).slice(0, 7))!;
  const requested = parsePeriod(month);
  const period = requested && requested <= thisPeriod ? requested : thisPeriod;
  const sheet = await getBalanceSheet(household.id, period);

  return (
    <>
      <PageHeader
        title="Catat saldo"
        description={`Per 1 ${formatPeriod(period)}`}
        action={<MonthSelect value={periodMonth(period)} max={periodMonth(thisPeriod)} />}
      />
      {sheet.entries.length === 0 ? (
        <EmptyState
          title="Belum ada aset"
          description="Tambahkan rekening atau aset dulu, baru saldonya bisa dicatat."
          action={
            <Button nativeButton={false} render={<Link href="/assets/new" />}>
              Tambah aset
            </Button>
          }
        />
      ) : (
        // key: pindah bulan mengosongkan isian yang belum disimpan.
        <BalanceForm key={period} period={period} sheet={sheet} defaultOwnership={household.spouse} />
      )}
    </>
  );
}
