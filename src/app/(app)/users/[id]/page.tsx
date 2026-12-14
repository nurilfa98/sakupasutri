// Halaman /users/[id] (admin platform): data akun, langganan, nonaktifkan, hapus permanen.

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageSkeleton } from "@/components/page-skeletons";
import { ManageSubscription } from "@/features/subscriptions/components/manage-subscription";
import { getSubscriptionOfUser } from "@/features/subscriptions/queries";
import { UserAccountActions } from "@/features/users/components/user-account-actions";
import { StatusBadge, userStatus } from "@/features/users/components/user-badges";
import { getUserDetail, type UserDetail } from "@/features/users/queries";
import { requirePermission } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { formatDateTime } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Detail Pengguna",
};

export default function UserDetailPage({ params }: PageProps<"/users/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton back />}>
      {params.then(({ id }) => (
        <UserDetailContent id={id} />
      ))}
    </Suspense>
  );
}

async function UserDetailContent({ id }: { id: string }) {
  const actor = await requirePermission("user:view");
  const user = await getUserDetail(id);
  if (!user) notFound();
  const subscription = await getSubscriptionOfUser(user.id);

  return (
    <>
      <PageHeader
        title={user.fullName}
        description={user.email}
        backHref="/users"
        action={<StatusBadge status={userStatus(user)} />}
      />
      <Card>
        <CardHeader>
          <CardTitle>Data akun</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            <Item label="Terdaftar">{formatDateTime(user.createdAt)}</Item>
            <Item label="Cara masuk">
              {[user.hasGoogle && "Google", user.hasPassword && "Email & password"].filter(Boolean).join(", ")}
            </Item>
            <Item label="Ruang Keluarga">
              {user.household
                ? `${user.household.memberRole === "OWNER" ? "Pemilik" : "Anggota"}, ${user.household.memberCount} orang`
                : "Tidak punya"}
            </Item>
            <Item label="Memantau dana titipan">{user.watchedFundCount} dana</Item>
          </dl>
        </CardContent>
      </Card>
      {subscription && can(actor, "user:manage") && (
        <Card>
          <CardHeader>
            <CardTitle>Langganan</CardTitle>
          </CardHeader>
          <CardContent>
            <ManageSubscription userId={user.id} subscription={subscription} />
          </CardContent>
        </Card>
      )}
      {can(actor, "user:manage") && (
        <Card>
          <CardHeader>
            <CardTitle>Kelola akun</CardTitle>
          </CardHeader>
          <CardContent>
            <UserAccountActions
              user={{ id: user.id, fullName: user.fullName, email: user.email, isActive: user.isActive }}
              impact={describeImpact(user)}
            />
          </CardContent>
        </Card>
      )}
    </>
  );
}

function describeImpact({ household }: UserDetail) {
  if (household?.memberRole !== "OWNER") return "Akun ini dan semua aksesnya dihapus.";
  return household.memberCount > 1
    ? "Seluruh Ruang Keluarga ikut terhapus: aset dan saldo suami & istri, dana titipan, pinjaman, dan fotonya. Akun pasangannya tetap ada, tetapi kosong."
    : "Seluruh Ruang Keluarga ikut terhapus: aset, saldo, dana titipan, pinjaman, dan fotonya.";
}

function Item({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  );
}
