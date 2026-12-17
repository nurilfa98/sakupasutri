// Bar menu bawah di HP, disembunyikan mulai layar md (di sana header-nav.tsx):
//
//   Suami/istri : Beranda · Aset · (+) Catat · Titipan · Akun
//   Admin       : Beranda · Pengguna · Audit · Error · Akun
//
// Tombol tengah suami/istri membuka pencatatan saldo bulanan, yaitu hal yang
// paling sering dilakukan.
//
// Bar ini `sticky bottom-0` di dasar tata letak (bukan `fixed`): lebarnya selalu
// sama dengan halaman dan ia menempel di dasar layar selama halaman digulir.
// Dengan `fixed`, di HP bar bisa ikut melebar atau bergeser saat isi halaman
// berubah (misal tombol "sembunyikan nominal" mengubah lebar tabel). Lima kolom
// sama lebar (grid) menjaga kelima menu tetap muat.
//
// Target sentuh setiap menu minimal 52px. env(safe-area-inset-bottom) menjaga
// agar bar tidak tertutup garis gestur iPhone.

"use client";

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { isActivePath, NAV_ITEMS, RECORD_HREF, type NavItem, type NavKind } from "./nav-config";

const itemClass =
  "flex min-h-13 min-w-0 flex-col items-center justify-end gap-1 rounded-lg text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function BottomNav({ kind }: { kind: NavKind }) {
  const pathname = usePathname();
  const links = NAV_ITEMS[kind].map((item) => (
    <NavLink key={item.href} item={item} active={isActivePath(pathname, item.href)} />
  ));

  return (
    <nav
      aria-label="Menu utama"
      className="sticky bottom-0 z-30 grid grid-cols-5 items-end border-t bg-card px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      {kind === "member" ? (
        <>
          {links.slice(0, 2)}
          <RecordLink active={isActivePath(pathname, RECORD_HREF)} />
          {links.slice(2)}
        </>
      ) : (
        links
      )}
    </nav>
  );
}

function RecordLink({ active }: { active: boolean }) {
  return (
    <Link
      href={RECORD_HREF}
      aria-current={active ? "page" : undefined}
      className={cn(
        itemClass,
        "group/nav",
        active ? "font-bold text-brand-soft-foreground" : "font-medium text-muted-foreground",
      )}
    >
      <span className="-mt-6 flex size-12 items-center justify-center rounded-2xl bg-brand text-brand-foreground shadow-md transition duration-150 group-active/nav:scale-90 group-active/nav:brightness-95">
        <PlusIcon className="size-6" />
      </span>
      Catat
    </Link>
  );
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(itemClass, active ? "font-bold text-brand-soft-foreground" : "font-medium text-muted-foreground")}
    >
      <item.icon className="size-5.5" strokeWidth={active ? 2.25 : 1.75} />
      {item.title}
    </Link>
  );
}
