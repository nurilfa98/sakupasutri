// Layout untuk SEMUA halaman setelah login (route group "(app)").
//
//   HP      : header (logo, mata, lonceng, user) · konten · bar menu bawah
//   Desktop : header (logo, tab menu, Catat saldo, ...) · konten
//
// Tidak ada sidebar. Menunya tergantung siapa yang masuk: suami/istri, admin
// platform (menu pengelolaan aplikasi, tanpa apa pun tentang uang), atau keluarga
// besar yang hanya memantau dana titipan (tanpa menu).
//
// Bagian yang membaca cookie dibungkus <Suspense> (wajib dengan cacheComponents),
// sehingga kerangka halaman tampil instan.
//
// Catatan keamanan: layout TIDAK dirender ulang saat pindah halaman, jadi setiap
// page/action tetap wajib mengecek akses sendiri (features/households/access.ts
// atau lib/auth/dal.ts).
//
// Referensi:
// - node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md
// - node_modules/next/dist/docs/01-app/02-guides/authentication.md (Layouts and auth checks)

import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { BottomNav } from "@/components/layout/bottom-nav";
import { HeaderNav } from "@/components/layout/header-nav";
import { RECORD_HREF, type NavKind } from "@/components/layout/nav-config";
import { HideMoneyToggle } from "@/components/money";
import { ToneBadge } from "@/components/tone-badge";
import { Button } from "@/components/ui/button";
import { UserMenu, UserMenuSkeleton } from "@/features/auth/components/user-menu";
import { getHouseholdOf } from "@/features/households/access";
import { NotificationBell, NotificationBellSkeleton } from "@/features/notifications/components/notification-bell";
import { SubscriptionBanner } from "@/features/subscriptions/components/subscription-banner";
import { verifySession } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";

export default function AppLayout({ children }: LayoutProps<"/">) {
  // overflow-x-clip: isi yang terlalu lebar tidak boleh melebarkan halaman (di HP itu
  // membuat bar menu bawah ikut melebar dan sebagian menunya keluar layar).
  return (
    <div className="flex min-h-svh flex-col overflow-x-clip">
      <AppHeader
        badge={
          <Suspense>
            <AdminBadge />
          </Suspense>
        }
        nav={
          <Suspense>
            <DesktopNav />
          </Suspense>
        }
        actions={
          <Suspense fallback={<span className="size-10" />}>
            <FinanceActions />
          </Suspense>
        }
        bell={
          <Suspense fallback={<NotificationBellSkeleton />}>
            <NotificationBell />
          </Suspense>
        }
        userMenu={
          <Suspense fallback={<UserMenuSkeleton />}>
            <HeaderUserMenu />
          </Suspense>
        }
      />
      {/* Bar menu bawah (HP) berada di bawah <main> dan menempel di dasar layar, jadi
          tidak perlu ruang cadangan di bawah konten. */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 pt-5 pb-8 md:pt-8 md:pb-12">
        <Suspense>
          <PlanBanner />
        </Suspense>
        {children}
      </main>
      <Suspense>
        <MobileNav />
      </Suspense>
    </div>
  );
}

async function getNavKind(): Promise<NavKind | null> {
  const user = await verifySession();
  if (!can(user, "finance:use")) return "admin";
  return (await getHouseholdOf(user)) ? "member" : null;
}

async function AdminBadge() {
  // Di tablet (md sampai lg) tempatnya dipakai menu.
  return (
    (await getNavKind()) === "admin" && (
      <ToneBadge tone="active" className="md:max-lg:hidden">
        Admin
      </ToneBadge>
    )
  );
}

async function DesktopNav() {
  const kind = await getNavKind();
  return kind && <HeaderNav kind={kind} />;
}

async function MobileNav() {
  const kind = await getNavKind();
  return kind && <BottomNav kind={kind} />;
}

// "Catat saldo" (desktop; di HP tombol tengah bar bawah) dan tombol mata.
async function FinanceActions() {
  const kind = await getNavKind();
  if (kind === "admin") return null;
  return (
    <>
      {kind === "member" && (
        <Button className="mr-1.5 hidden md:inline-flex" nativeButton={false} render={<Link href={RECORD_HREF} />}>
          <PlusIcon />
          <span className="max-lg:sr-only">Catat saldo</span>
        </Button>
      )}
      <HideMoneyToggle />
    </>
  );
}

async function PlanBanner() {
  const user = await verifySession();
  const household = await getHouseholdOf(user);
  return household && <SubscriptionBanner plan={household.plan} />;
}

async function HeaderUserMenu() {
  const user = await verifySession();
  return <UserMenu user={{ fullName: user.fullName, email: user.email }} />;
}
