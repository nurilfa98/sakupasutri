// Halaman /shared/[id]: tampilan keluarga besar untuk satu dana titipan. Hanya
// membaca, huruf besar, satu kolom, tanpa menu.
//
// KEAMANAN: halaman ini hanya boleh memakai query dari features/funds dan
// features/activity (per dana). Jangan pernah mengambil data aset di sini.

import { ChevronDownIcon } from "lucide-react";
import type { Metadata } from "next";
import { after } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Money } from "@/components/money";
import { PageSkeleton } from "@/components/page-skeletons";
import { ActivityList } from "@/features/activity/components/activity-list";
import { listFundActivity } from "@/features/activity/queries";
import { EntryList } from "@/features/funds/components/entry-list";
import { LoanProgress } from "@/features/funds/components/loan-card";
import { FUND_CATEGORY_LABELS } from "@/features/funds/constants";
import { buildFundEntries, spendingByCategory } from "@/features/funds/entries";
import { summarizeFund } from "@/features/funds/ledger";
import { toLoanView } from "@/features/funds/loan-view";
import { getFundCreatorName, listLoans, listRepayments, listTransactions } from "@/features/funds/queries";
import { requireFundReader } from "@/features/households/access";
import { markFundSeen } from "@/features/invitations/service";

export const metadata: Metadata = {
  title: "Dana titipan keluarga",
};

export default function SharedFundPage({ params }: PageProps<"/shared/[id]">) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-7 text-lg">
      <Suspense fallback={<PageSkeleton />}>
        {params.then(({ id }) => (
          <SharedFundContent id={id} />
        ))}
      </Suspense>
    </div>
  );
}

async function SharedFundContent({ id }: { id: string }) {
  const { user, fund } = await requireFundReader(id);
  const [summary, transactions, loans, managerName, activity] = await Promise.all([
    summarizeFund(fund.id),
    listTransactions(fund.id),
    listLoans(fund.id),
    getFundCreatorName(fund.id),
    listFundActivity(fund.id),
  ]);
  const repayments = await listRepayments(loans.map((loan) => loan.id));
  const categories = spendingByCategory(transactions);
  const running = loans.filter((loan) => loan.remaining > 0);

  after(() => markFundSeen(fund.id, user.id));

  return (
    <>
      <PageHeader title={fund.name} description={managerName && `Dikelola oleh ${managerName}`} />

      <section className="flex flex-col gap-3 rounded-3xl bg-trust p-6 text-trust-foreground">
        <h2 className="font-semibold">Sisa dana</h2>
        <Money
          value={summary.held}
          className="text-[clamp(2rem,10vw,3rem)] leading-tight font-extrabold tracking-tight"
        />
        <p>
          Dari <Money value={summary.received} className="font-bold" />, terpakai{" "}
          <Money value={summary.spent} className="font-bold" />
          {summary.outstanding > 0 && (
            <>
              {" "}
              dan masih dipinjam <Money value={summary.outstanding} className="font-bold" />
            </>
          )}
          .
        </p>
      </section>

      {categories.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-extrabold">Dipakai untuk apa</h2>
          <ul className="flex flex-col gap-4 rounded-2xl border bg-card p-5">
            {categories.map(({ category, amount }) => (
              <li key={category} className="flex flex-col gap-1.5">
                <div className="flex flex-wrap justify-between gap-x-3">
                  <span>{FUND_CATEGORY_LABELS[category]}</span>
                  <Money value={amount} className="font-bold" />
                </div>
                <div className="h-3 rounded-r-sm bg-muted" aria-hidden>
                  <div
                    className="h-full min-w-1 rounded-r-sm bg-brand"
                    style={{ width: `${(amount / categories[0].amount) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {running.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-extrabold">Sedang dipinjam</h2>
          {running.map((loan) => (
            <div key={loan.id} className="rounded-2xl border bg-card p-5">
              <LoanProgress loan={toLoanView(loan)} />
            </div>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-extrabold">Semua catatan</h2>
        <EntryList entries={buildFundEntries({ transactions, loans, repayments })} large />
      </section>

      <details className="group text-base">
        <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 text-xl font-extrabold">
          Riwayat perubahan
          <ChevronDownIcon className="size-6 text-muted-foreground transition-transform group-open:rotate-180" />
        </summary>
        <p className="mb-3 text-muted-foreground">Termasuk catatan yang diubah atau dihapus.</p>
        <ActivityList items={activity} />
      </details>
    </>
  );
}
