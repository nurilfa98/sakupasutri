// Halaman /funds/[id]/loans: semua pinjaman dari dana titipan, dipisah Berjalan
// dan Lunas (?status=paid).

import { PlusIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { Money } from "@/components/money";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/page-skeletons";
import { LoanProgress } from "@/features/funds/components/loan-card";
import { toLoanView } from "@/features/funds/loan-view";
import { listLoans } from "@/features/funds/queries";
import { requireFundManager } from "@/features/households/access";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pinjaman",
};

type Props = PageProps<"/funds/[id]/loans">;

export default function LoansPage(props: Props) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <Suspense fallback={<PageSkeleton back />}>
        {/* key: ganti tab menampilkan skeleton lagi. */}
        {props.searchParams.then(({ status }) => (
          <Suspense key={String(status)} fallback={<PageSkeleton back />}>
            <LoansContent {...props} />
          </Suspense>
        ))}
      </Suspense>
    </div>
  );
}

async function LoansContent({ params, searchParams }: Props) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { fund } = await requireFundManager(id);
  const loans = await listLoans(fund.id);
  const base = `/funds/${fund.id}/loans`;
  const showPaid = query.status === "paid";
  const running = loans.filter((loan) => loan.remaining > 0);
  const paid = loans.filter((loan) => loan.remaining === 0);
  const visible = showPaid ? paid : running;
  const tabs = [
    { label: `Berjalan (${running.length})`, href: base, active: !showPaid },
    { label: `Lunas (${paid.length})`, href: `${base}?status=paid`, active: showPaid },
  ];

  return (
    <>
      <PageHeader
        title="Pinjaman"
        description={fund.name}
        backHref={`/funds/${fund.id}`}
        action={
          <Button nativeButton={false} render={<Link href={`${base}/new`} />}>
            <PlusIcon />
            Pinjaman baru
          </Button>
        }
      />
      <section className="rounded-3xl bg-trust-soft p-5 text-trust-soft-foreground">
        <h2 className="text-sm">Belum dikembalikan</h2>
        <Money
          value={running.reduce((total, loan) => total + loan.remaining, 0)}
          className="text-3xl font-extrabold tracking-tight"
        />
      </section>
      <nav aria-label="Status pinjaman" className="flex gap-1.5 rounded-xl bg-muted p-1.5">
        {tabs.map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.active ? "page" : undefined}
            className={cn(
              "flex min-h-10 flex-1 items-center justify-center rounded-lg text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring",
              tab.active ? "bg-card text-brand-soft-foreground shadow-sm" : "text-muted-foreground",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
      {visible.length === 0 ? (
        <EmptyState title={showPaid ? "Belum ada pinjaman yang lunas" : "Tidak ada pinjaman berjalan"} />
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((loan) => (
            <li key={loan.id}>
              <Link
                href={`${base}/${loan.id}`}
                className="block rounded-2xl border bg-card p-4 outline-none hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-ring"
              >
                <LoanProgress loan={toLoanView(loan)} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
