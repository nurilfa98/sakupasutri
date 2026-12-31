// Halaman /funds/[id] (dibuka dari kartu di /funds): pengelola melihat sisa uang, mencatat, dan membuka
// pinjaman, keluarga, serta riwayat.

import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  HandCoinsIcon,
  HistoryIcon,
  LandmarkIcon,
  SettingsIcon,
  UsersIcon,
} from "lucide-react";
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
import { parseEntryPeriod, UNDATED_PERIOD } from "@/features/funds/constants";
import { buildFundEntries, entryPeriodOptions, spendingByCategory } from "@/features/funds/entries";
import { summarizeFund } from "@/features/funds/ledger";
import { toLoanView } from "@/features/funds/loan-view";
import {
  countPlacements,
  countViewers,
  listEntryPeriods,
  listLoans,
  listRepayments,
  listTransactions,
} from "@/features/funds/queries";
import { requireFundManager } from "@/features/households/access";
import { SPOUSE_LABELS } from "@/features/households/constants";
import { zonedDateString } from "@/lib/dates";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dana titipan",
};

export default function FundPage({ params, searchParams }: PageProps<"/funds/[id]">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      {Promise.all([params, searchParams]).then(([{ id }, query]) => (
        <FundContent id={id} year={query.tahun} />
      ))}
    </Suspense>
  );
}

async function FundContent({ id, year }: { id: string; year: unknown }) {
  const { fund } = await requireFundManager(id);
  const currentYear = zonedDateString(new Date()).slice(0, 4);
  const period = parseEntryPeriod(year, currentYear);
  // Catatan & kategori hanya untuk satu tahun; ganti tahun = ambil ulang dari database.
  const [summary, transactions, loans, viewerCount, placementCount, available] = await Promise.all([
    summarizeFund(fund.id),
    listTransactions(fund.id, period),
    listLoans(fund.id),
    countViewers(fund.id),
    countPlacements(fund.id),
    listEntryPeriods(fund.id),
  ]);
  const repayments = await listRepayments(
    loans.map((loan) => loan.id),
    period,
  );
  const running = loans.filter((loan) => loan.remaining > 0);
  const base = `/funds/${fund.id}`;
  const categories = spendingByCategory(transactions);
  const entries = buildFundEntries({ transactions, loans, repayments }, period, fund.id);

  return (
    <>
      <PageHeader
        title={fund.name}
        description={`Dipegang ${SPOUSE_LABELS[fund.holder].toLowerCase()}${viewerCount > 0 ? ` · ${viewerCount} keluarga memantau` : ""}`}
        backHref="/funds"
      />
      <CategoryFilterProvider>
        <div className="grid items-start gap-3 lg:grid-cols-[2fr_3fr]">
          <div className="flex min-w-0 flex-col gap-3">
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
              <MenuItem
                href={`${base}/placements`}
                icon={LandmarkIcon}
                title="Disimpan di mana"
                description={placementCount > 0 ? `${placementCount} aset` : "Belum diatur"}
              />
              <MenuItem href={`${base}/history`} icon={HistoryIcon} title="Riwayat perubahan" />
              <MenuItem href={`${base}/settings`} icon={SettingsIcon} title="Atur dana ini" />
            </MenuList>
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
              {available.years.length === 0 && !available.hasUndated ? (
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
        "h-20 flex-col gap-1.5 rounded-2xl px-2 text-sm active:scale-95 active:brightness-95",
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
