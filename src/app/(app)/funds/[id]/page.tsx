// Halaman /funds/[id]: pengelola melihat sisa uang, mencatat, dan membuka
// pinjaman, keluarga, serta riwayat.

import { ArrowDownLeftIcon, ArrowUpRightIcon, HandCoinsIcon, HistoryIcon, SettingsIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { MenuItem, MenuList } from "@/components/menu-list";
import { Button } from "@/components/ui/button";
import { DashboardSkeleton } from "@/components/page-skeletons";
import {
  CategoryBreakdown,
  CategoryFilterProvider,
  ENTRIES_ANCHOR,
  EntriesHeading,
} from "@/features/funds/components/category-breakdown";
import { EntryList } from "@/features/funds/components/entry-list";
import { HeldCard } from "@/features/funds/components/held-card";
import { LoanProgress } from "@/features/funds/components/loan-card";
import { buildFundEntries, spendingByCategory } from "@/features/funds/entries";
import { summarizeFund } from "@/features/funds/ledger";
import { toLoanView } from "@/features/funds/loan-view";
import { countViewers, listFunds, listLoans, listRepayments, listTransactions } from "@/features/funds/queries";
import { requireFundManager } from "@/features/households/access";
import { SPOUSE_LABELS } from "@/features/households/constants";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dana titipan",
};

export default function FundPage({ params }: PageProps<"/funds/[id]">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      {params.then(({ id }) => (
        <FundContent id={id} />
      ))}
    </Suspense>
  );
}

async function FundContent({ id }: { id: string }) {
  const { fund, household } = await requireFundManager(id);
  const [summary, transactions, loans, viewerCount, funds] = await Promise.all([
    summarizeFund(fund.id),
    listTransactions(fund.id),
    listLoans(fund.id),
    countViewers(fund.id),
    listFunds(household.id),
  ]);
  const repayments = await listRepayments(loans.map((loan) => loan.id));
  const running = loans.filter((loan) => loan.remaining > 0);
  const base = `/funds/${fund.id}`;
  const categories = spendingByCategory(transactions);
  const entries = buildFundEntries({ transactions, loans, repayments }, fund.id);

  return (
    <>
      <PageHeader
        title={fund.name}
        description={`Dipegang ${SPOUSE_LABELS[fund.holder].toLowerCase()}${viewerCount > 0 ? ` · ${viewerCount} keluarga memantau` : ""}`}
        backHref={funds.length > 1 ? "/funds" : undefined}
      />
      <CategoryFilterProvider>
        <div className="grid items-start gap-5 lg:grid-cols-[2fr_3fr]">
          <div className="flex min-w-0 flex-col gap-5">
            <HeldCard title="Sisa uang yang dipegang" summary={summary} />
            <div className="grid grid-cols-3 gap-2">
              <ActionTile
                href={`${base}/transactions/new?direction=OUT`}
                icon={ArrowUpRightIcon}
                label="Uang keluar"
                primary
              />
              <ActionTile href={`${base}/transactions/new?direction=IN`} icon={ArrowDownLeftIcon} label="Uang masuk" />
              <ActionTile href={`${base}/loans`} icon={HandCoinsIcon} label="Pinjaman" />
            </div>
            {running.length > 0 && (
              <section className="flex flex-col gap-2">
                <h2 className="px-1 font-bold">Pinjaman berjalan</h2>
                {running.map((loan) => (
                  <Link
                    key={loan.id}
                    href={`${base}/loans/${loan.id}`}
                    className="rounded-2xl border bg-card p-4 outline-none hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <LoanProgress loan={toLoanView(loan)} />
                  </Link>
                ))}
              </section>
            )}
            <MenuList>
              <MenuItem
                href={`${base}/family`}
                icon={UsersIcon}
                title="Keluarga yang memantau"
                description={viewerCount > 0 ? `${viewerCount} orang` : "Undang lewat tautan"}
              />
              <MenuItem href={`${base}/history`} icon={HistoryIcon} title="Riwayat perubahan" />
              <MenuItem href={`${base}/settings`} icon={SettingsIcon} title="Atur dana ini" />
            </MenuList>
            {categories.length > 0 && <CategoryBreakdown title="Terpakai untuk" categories={categories} />}
          </div>

          <section id={ENTRIES_ANCHOR} className="flex min-w-0 scroll-mt-20 flex-col gap-3 md:scroll-mt-28">
            <EntriesHeading />
            {transactions.length + loans.length === 0 ? (
              <EmptyState
                title="Mulai dari uang yang dititipkan"
                description={`Catat jumlah yang Anda terima. Saat ini tercatat ${formatRupiah(0)}.`}
                action={
                  <Button nativeButton={false} render={<Link href={`${base}/transactions/new?direction=IN`} />}>
                    Catat uang masuk
                  </Button>
                }
              />
            ) : (
              <EntryList entries={entries} />
            )}
          </section>
        </div>
      </CategoryFilterProvider>
    </>
  );
}

function ActionTile({
  href,
  icon: Icon,
  label,
  primary,
}: {
  href: string;
  icon: typeof HandCoinsIcon;
  label: string;
  primary?: boolean;
}) {
  return (
    <Button
      variant={primary ? "default" : "outline"}
      className={cn(
        "h-20 flex-col gap-1.5 rounded-2xl px-2 text-sm",
        !primary &&
          "border-transparent bg-brand-soft text-brand-soft-foreground hover:bg-brand-soft hover:text-brand-soft-foreground dark:border-transparent dark:bg-brand-soft dark:hover:bg-brand-soft",
      )}
      nativeButton={false}
      render={<Link href={href} />}
    >
      <Icon className="size-5" />
      {label}
    </Button>
  );
}
