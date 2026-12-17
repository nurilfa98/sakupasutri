// Judul + deskripsi di bagian atas setiap halaman, supaya tampilannya seragam.
//
// Komponen ini statis (tidak membaca cookie/database), jadi ikut dirender saat
// build dan ikut di-prefetch. Saat link menu diklik, judul halaman
// langsung muncul tanpa menunggu server.
//
// - `backHref`: tombol panah kembali, untuk halaman di bawah menu utama.
// - `action`  : tombol di kanan judul, misalnya "Tambah aset".

import { ChevronLeftIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  action,
  backHref,
}: {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  backHref?: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {backHref && (
        <Link
          href={backHref}
          aria-label="Kembali"
          className="flex size-11 shrink-0 items-center justify-center rounded-xl border bg-card transition duration-150 outline-none hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-ring active:scale-90 active:brightness-95"
        >
          <ChevronLeftIcon className="size-5" />
        </Link>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  );
}
