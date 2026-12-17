// Halaman /account: pintu ke profil, keamanan, dan (selain admin platform) Ruang
// Keluarga, langganan, serta dana titipan yang dipantau.

import { BellIcon, CrownIcon, HeartHandshakeIcon, ShieldCheckIcon, UserRoundIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { MenuItem, MenuList } from "@/components/menu-list";
import { ThemeMenuItem } from "@/components/theme/theme-menu-item";
import { ListSkeleton } from "@/components/page-skeletons";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { getHouseholdOf, listWatchedFunds } from "@/features/households/access";
import { planSummary } from "@/features/subscriptions/labels";
import { verifySession } from "@/lib/auth/dal";
import { APP_VERSION_LABEL } from "@/lib/version";

export const metadata: Metadata = {
  title: "Akun",
};

export default function AccountPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <PageHeader title="Akun" description="Kelola profil, keamanan, dan pengaturan akun Anda." />
      <Suspense fallback={<ListSkeleton />}>
        <AccountContent />
      </Suspense>
    </div>
  );
}

async function AccountContent() {
  const user = await verifySession();
  const [household, watchedFunds] = await Promise.all([getHouseholdOf(user), listWatchedFunds(user)]);

  return (
    <>
      <MenuList>
        <MenuItem href="/account/profile" icon={UserRoundIcon} title={user.fullName} description={user.email} />
        {household && (
          <MenuItem
            href="/account/household"
            icon={HeartHandshakeIcon}
            title="Ruang Keluarga"
            description={household.name}
          />
        )}
        {household && (
          <MenuItem
            href="/account/subscription"
            icon={CrownIcon}
            title="Langganan & unduh data"
            description={planSummary(household.plan)}
          />
        )}
        <MenuItem
          href="/account/security"
          icon={ShieldCheckIcon}
          title="Keamanan"
          description="Password dan perangkat yang sedang masuk"
        />
        <MenuItem href="/notifications" icon={BellIcon} title="Notifikasi" description="Kabar di lonceng dan di HP" />
      </MenuList>

      {watchedFunds.length > 0 && (
        <MenuList title="Dana titipan yang saya pantau">
          {watchedFunds.map((fund) => (
            <MenuItem key={fund.id} href={`/shared/${fund.id}`} icon={UsersIcon} title={fund.name} />
          ))}
        </MenuList>
      )}

      <MenuList>
        <ThemeMenuItem />
      </MenuList>
      <LogoutButton />
      <p className="text-center text-sm text-muted-foreground">{APP_VERSION_LABEL}</p>
    </>
  );
}
