// Menu utama. Satu daftar dipakai dua tampilan: bar bawah di HP (bottom-nav.tsx)
// dan tab di header desktop (header-nav.tsx). Aplikasi ini TIDAK punya sidebar.
//
// Suami/istri dan admin platform punya menu masing-masing. Keluarga besar yang
// hanya memantau dana titipan tidak melihat menu sama sekali.

import {
  BugIcon,
  HandCoinsIcon,
  HouseIcon,
  ScrollTextIcon,
  UserRoundIcon,
  UsersIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { title: string; href: string; icon: LucideIcon };

export type NavKind = "member" | "admin";

export const NAV_ITEMS: Record<NavKind, NavItem[]> = {
  member: [
    { title: "Beranda", href: "/", icon: HouseIcon },
    { title: "Aset", href: "/assets", icon: WalletIcon },
    { title: "Titipan", href: "/funds", icon: HandCoinsIcon },
    { title: "Akun", href: "/account", icon: UserRoundIcon },
  ],
  admin: [
    { title: "Beranda", href: "/", icon: HouseIcon },
    { title: "Pengguna", href: "/users", icon: UsersIcon },
    { title: "Audit", href: "/audit", icon: ScrollTextIcon },
    { title: "Error", href: "/error-logs", icon: BugIcon },
    { title: "Akun", href: "/account", icon: UserRoundIcon },
  ],
};

// Khusus suami/istri: tombol tengah di HP, dan tombol "Catat saldo" di desktop.
export const RECORD_HREF = "/balances";

export function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

// Hover tombol ikon di header (mata, tema, lonceng, kembali). Menimpa varian ghost,
// termasuk versi gelap dan saat menunya terbuka (aria-expanded).
export const NAV_ICON_BUTTON_CLASS =
  "hover:bg-brand-soft hover:text-brand-soft-foreground aria-expanded:bg-brand-soft aria-expanded:text-brand-soft-foreground dark:hover:bg-brand-soft";
