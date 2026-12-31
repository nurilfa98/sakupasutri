// Halaman /shared/[id]: tampilan keluarga besar untuk satu dana titipan. Hanya
// membaca dan tanpa menu. Tata letaknya sama dengan /funds/[id] (kartu sisa dana,
// pinjaman berjalan, terpakai untuk, lalu catatan), tanpa tombol aksi.
//
// KEAMANAN: halaman ini hanya boleh memakai query dari features/funds dan
// features/activity (per dana). Jangan pernah mengambil data aset di sini.

import type { Metadata } from "next";
import { after } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { PageSkeleton } from "@/components/page-skeletons";
import {
  CategoryBreakdown,
  CategoryFilterProvider,
  ENTRIES_ANCHOR,
  EntriesHeading,
} from "@/features/funds/components/category-breakdown";
import { EntryList } from "@/features/funds/components/entry-list";
import { HeldCard } from "@/features/funds/components/held-card";
import { LoanProgress } from "@/features/funds/components/loan-card";
import { parseEntryPeriod, UNDATED_PERIOD } from "@/features/funds/constants";
import { buildFundEntries, entryPeriodOptions, spendingByCategory } from "@/features/funds/entries";
import { summarizeFund } from "@/features/funds/ledger";
import { toLoanView } from "@/features/funds/loan-view";
import {
  getFundCreatorName,
  listEntryPeriods,
  listLoans,
  listRepayments,
  listTransactions,
} from "@/features/funds/queries";
import { requireFundReader } from "@/features/households/access";
import { markFundSeen } from "@/features/invitations/service";
import { zonedDateString } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Dana titipan keluarga",
};

export default function SharedFundPage({ params, searchParams }: PageProps<"/shared/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {Promise.all([params, searchParams]).then(([{ id }, query]) => (
        <SharedFundContent id={id} year={query.tahun} />
      ))}
    </Suspense>
  );
}

async function SharedFundContent({ id, year }: { id: string; year: unknown }) {
  const { user, fund } = await requireFundReader(id);
  const currentYear = zonedDateString(new Date()).slice(0, 4);
  const period = parseEntryPeriod(year, currentYear);
  // Catatan & kategori hanya untuk satu tahun; ganti tahun = ambil ulang dari database.
  const [summary, transactions, loans, managerName, available] = await Promise.all([
    summarizeFund(fund.id),
    listTransactions(fund.id, period),
    listLoans(fund.id),
    getFundCreatorName(fund.id),
    listEntryPeriods(fund.id),
  ]);
  const repayments = await listRepayments(
    loans.map((loan) => loan.id),
    period,
  );
  const running = loans.filter((loan) => loan.remaining > 0);
  const categories = spendingByCategory(transactions);
  const entries = buildFundEntries({ transactions, loans, repayments }, period);

  after(() => markFundSeen(fund.id, user.id));

  return (
    <>
      <PageHeader title={fund.name} description={managerName && `Dikelola oleh ${managerName}`} />
      <CategoryFilterProvider>
        <div className="grid items-start gap-3 lg:grid-cols-[2fr_3fr]">
          <div className="flex min-w-0 flex-col gap-3">
            <HeldCard title="Sisa dana" summary={summary} receivedLabel="Dari" compact />
            {running.length > 0 && (
              <section className="flex flex-col gap-2">
                <h2 className="px-1 font-bold">Pinjaman berjalan</h2>
                {running.map((loan) => (
                  <div key={loan.id} className="rounded-2xl border bg-card p-4">
                    <LoanProgress loan={toLoanView(loan)} />
                  </div>
                ))}
              </section>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            {categories.length > 0 && (
              <CategoryBreakdown
                title={`Terpakai untuk · ${period === UNDATED_PERIOD ? "Tanpa tanggal" : period}`}
                categories={categories}
              />
            )}
            <section id={ENTRIES_ANCHOR} className="flex min-w-0 scroll-mt-20 flex-col gap-1.5 md:scroll-mt-28">
              <EntriesHeading periods={entryPeriodOptions(available, currentYear)} selected={period} />
              <EntryList entries={entries} />
            </section>
          </div>
        </div>
      </CategoryFilterProvider>
    </>
  );
}
