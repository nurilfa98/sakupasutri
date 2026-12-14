// Kerangka abu-abu selama data dimuat, dipakai sebagai fallback <Suspense> di
// setiap halaman. Pilih yang bentuknya paling mirip isi halamannya:
//
//   ListSkeleton      : kartu berisi baris (daftar aset, menu, notifikasi)
//   FormSkeleton      : kartu berisi isian
//   TableSkeleton     : kotak cari + tabel
//   PageSkeleton      : judul + isi, bila judulnya juga menunggu data
//   DashboardSkeleton : judul + kartu saldo besar + dua kolom (Beranda, dana titipan)
//
// Bila judul halaman statis, taruh <PageHeader> di luar <Suspense> dan pakai
// tiga yang pertama, supaya judulnya langsung tampil.

import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";

const range = (length: number) => Array.from({ length }, (_, index) => index);

function Loading({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div role="status" aria-label="Memuat" className={className}>
      {children}
    </div>
  );
}

export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <Loading className="divide-y overflow-hidden rounded-2xl border bg-card">
      {range(rows).map((row) => (
        <div key={row} className="flex min-h-16 items-center gap-3 px-4 py-3">
          <Skeleton className="size-10 shrink-0 rounded-xl" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="h-4 w-16 shrink-0" />
        </div>
      ))}
    </Loading>
  );
}

export function FormSkeleton({ fields = 3 }: { fields?: number }) {
  return (
    <Loading className="flex flex-col gap-5 rounded-2xl border bg-card p-4">
      {range(fields).map((field) => (
        <div key={field} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-11 w-full" />
        </div>
      ))}
      <Skeleton className="h-11 w-full sm:w-36" />
    </Loading>
  );
}

export function TableSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <Loading className="flex flex-col gap-3">
      <Skeleton className="h-11 w-full sm:max-w-xs" />
      <div className="divide-y overflow-hidden rounded-lg border bg-card">
        {range(rows).map((row) => (
          <div key={row} className="flex h-13 items-center gap-6 px-4">
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="hidden h-4 flex-1 md:block" />
            <Skeleton className="h-4 w-16 shrink-0" />
          </div>
        ))}
      </div>
    </Loading>
  );
}

function PageHeaderSkeleton({ back }: { back?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      {back && <Skeleton className="size-11 shrink-0 rounded-xl" />}
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-4 w-56 max-w-full" />
      </div>
    </div>
  );
}

export function PageSkeleton({ back, children = <ListSkeleton /> }: { back?: boolean; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <PageHeaderSkeleton back={back} />
      {children}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <PageSkeleton>
      <Skeleton className="h-44 w-full rounded-3xl" />
      <TwoListsSkeleton />
    </PageSkeleton>
  );
}

// Dua daftar, berdampingan di desktop.
export function TwoListsSkeleton() {
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <ListSkeleton rows={4} />
      <ListSkeleton rows={4} />
    </div>
  );
}
