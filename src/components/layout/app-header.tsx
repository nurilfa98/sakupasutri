// Header di bagian atas setiap halaman setelah login.
//
//   HP      : bar polos   [logo] [Admin]                      [mata] [lonceng] [user]
//   Desktop : kartu di atas pita hijau
//             [logo]      Beranda · Aset · Titipan · Akun     [Catat saldo] [mata] [lonceng] [tema] [user]
//
// Di desktop menunya tepat di tengah: kolom kiri dan kanan sama lebar (1fr) selama
// tempatnya cukup.
//
// Bagian yang membaca sesi diterima lewat slot supaya layout bisa membungkusnya
// dengan <Suspense>.

import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Brand } from "./brand";

type Slots = { badge: ReactNode; nav: ReactNode; actions: ReactNode; bell: ReactNode; userMenu: ReactNode };

export function AppHeader({ badge, nav, actions, bell, userMenu }: Slots) {
  return (
    <header className="sticky top-0 z-20 max-md:border-b max-md:bg-background/95 max-md:backdrop-blur md:bg-hero md:py-4">
      {/* Sengaja lebih lebar dari isi halaman (max-w-6xl = 72rem): 3 cm di kiri dan 3 cm di kanan. */}
      <div className="mx-auto w-full max-w-[calc(72rem+6cm)] md:px-4">
        <div className="flex h-15 items-center gap-4 px-4 md:grid md:grid-cols-[1fr_auto_1fr] md:rounded-xl md:bg-card md:shadow-sm">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              aria-label="Beranda"
              className="shrink-0 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Brand />
            </Link>
            {badge}
          </div>
          <div className="hidden md:block">{nav}</div>
          <div className="ml-auto flex shrink-0 items-center gap-0.5">
            {actions}
            {bell}
            <span className="hidden md:mr-1.5 md:inline-flex">
              <ThemeToggle />
            </span>
            {userMenu}
          </div>
        </div>
      </div>
    </header>
  );
}
