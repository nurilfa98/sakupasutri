// Menu user di pojok kanan navbar: avatar → dropdown berisi nama, email, link
// Akun, tombol Pasang aplikasi (hanya di HP), tombol Keluar, dan versi aplikasi.
// Avatar memakai inisial nama.
//
// Letaknya di features/auth (bukan components/layout) karena berisi logika
// auth (logout). Layout cukup "memasang" komponen ini ke slot navbar.
//
// Props `user` adalah DTO kecil dari server (lib/auth/dal.ts), jadi tidak ada
// data sensitif yang ikut terkirim ke browser.
//
// Referensi:
// - https://ui.shadcn.com/docs/components/dropdown-menu
// - node_modules/next/dist/docs/01-app/01-getting-started/07-mutating-data.md
//   (memanggil Server Action dari event handler)

"use client";

import { LogOutIcon, SmartphoneIcon, UserRoundIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useLogout } from "@/features/auth/hooks/use-logout";
import { InstallAppDialog } from "@/features/pwa/components/install-app-dialog";
import { useInstallApp } from "@/features/pwa/hooks/use-install-app";
import type { CurrentUser } from "@/lib/auth/dal";
import { APP_VERSION_LABEL } from "@/lib/version";

// "Budi Santoso" → "BS"
function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

export function UserMenu({ user }: { user: Pick<CurrentUser, "fullName" | "email"> }) {
  const { isPending, logout } = useLogout();
  // "Pasang aplikasi": hanya tampil di HP yang belum memasang aplikasi ini
  // (lihat features/pwa/hooks/use-install-app.ts).
  const install = useInstallApp();
  const [installGuideOpen, setInstallGuideOpen] = useState(false);

  return (
    <DropdownMenu>
      {/* render={<Button />}: trigger dirender sebagai Button shadcn */}
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            aria-label={`Menu ${user.fullName}`}
            title={user.fullName}
            className="h-auto rounded-full p-0 hover:ring-2 hover:ring-brand/40 aria-expanded:ring-2 aria-expanded:ring-brand/40 max-md:ml-1"
          />
        }
      >
        {/* Namanya ada di dalam dropdown; di sini cukup inisial. */}
        <Avatar className="size-8 md:size-10">
          <AvatarFallback className="bg-brand-soft font-bold text-brand-soft-foreground md:text-base">
            {getInitials(user.fullName)}
          </AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5">
            <span className="truncate text-sm font-medium text-foreground">{user.fullName}</span>
            <span className="truncate">{user.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {/* render={<Link />}: item menu dirender sebagai link Next.js */}
        <DropdownMenuItem render={<Link href="/account" />}>
          <UserRoundIcon />
          Akun
        </DropdownMenuItem>
        {install.mode !== "hidden" && (
          <DropdownMenuItem
            onClick={() => (install.mode === "native" ? install.promptInstall() : setInstallGuideOpen(true))}
          >
            <SmartphoneIcon />
            Pasang aplikasi
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        {/* Server Action dipanggil dari event handler; detail alur logout
            ada di hooks/use-logout.ts */}
        <DropdownMenuItem variant="destructive" disabled={isPending} onClick={logout}>
          <LogOutIcon />
          {isPending ? "Keluar..." : "Keluar"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <p className="px-1.5 py-1 text-center text-xs text-muted-foreground">{APP_VERSION_LABEL}</p>
      </DropdownMenuContent>

      {/* Dialog petunjuk pasang (iPhone & browser tanpa dialog bawaan). Sengaja
          di luar DropdownMenuContent: isi dropdown hilang begitu item diklik. */}
      {(install.mode === "ios" || install.mode === "manual") && (
        <InstallAppDialog platform={install.mode} open={installGuideOpen} onOpenChange={setInstallGuideOpen} />
      )}
    </DropdownMenu>
  );
}

export function UserMenuSkeleton() {
  return <Skeleton className="size-8 rounded-full max-md:ml-1 md:size-10" />;
}
