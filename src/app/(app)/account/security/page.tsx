// Halaman /account/security: ganti password, perangkat yang sedang masuk, dan hapus akun.

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { FormSkeleton } from "@/components/page-skeletons";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import { SessionList } from "@/features/auth/components/session-list";
import { listActiveSessions } from "@/features/auth/sessions";
import { getHouseholdOf } from "@/features/households/access";
import { listHouseholdMembers } from "@/features/households/queries";
import { DeleteOwnAccount } from "@/features/users/components/delete-own-account";
import { getOwnAccount } from "@/features/users/queries";
import { verifySession } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { getSession } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Keamanan",
};

export default function SecurityPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <PageHeader title="Keamanan" backHref="/account" />
      <Suspense fallback={<FormSkeleton />}>
        <SecurityContent />
      </Suspense>
    </div>
  );
}

async function SecurityContent() {
  const actor = await verifySession();
  const account = await getOwnAccount(actor.id);
  if (!account) redirect("/login");
  const [sessions, { sessionId }, household] = await Promise.all([
    listActiveSessions(actor.id),
    getSession(),
    getHouseholdOf(actor),
  ]);
  const members = household ? await listHouseholdMembers(household.id) : [];

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Password</CardTitle>
          {!account.hasPassword && (
            <CardDescription>
              Anda masuk lewat Google, jadi akun ini belum punya password. Buat password bila ingin juga bisa masuk
              dengan email.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          {account.hasPassword ? (
            <ChangePasswordForm email={account.email} />
          ) : (
            <Button variant="outline" nativeButton={false} render={<Link href="/forgot-password" />}>
              Buat password lewat email
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Perangkat yang sedang masuk</CardTitle>
          <CardDescription>
            Ada yang tidak Anda kenal? Keluarkan perangkatnya, lalu ganti password. Lokasi hanya perkiraan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SessionList
            hasPassword={account.hasPassword}
            sessions={sessions.map((session) => ({
              id: session.id,
              deviceLabel: session.deviceLabel,
              location: session.location,
              createdAtLabel: formatDateTime(session.createdAt),
              current: session.id === sessionId,
            }))}
          />
        </CardContent>
      </Card>

      {/* Admin platform tidak menghapus akunnya dari sini. */}
      {can(actor, "finance:use") && (
        <Card>
          <CardHeader>
            <CardTitle>Hapus akun</CardTitle>
          </CardHeader>
          <CardContent>
            <DeleteOwnAccount
              email={account.email}
              hasPassword={account.hasPassword}
              impact={describeImpact(household)}
              blocked={
                household?.memberRole === "OWNER" && members.length > 1
                  ? "Anda pemilik Ruang Keluarga dan masih ada pasangan di dalamnya. Keluarkan pasangan dulu di Akun → Ruang Keluarga, sebab menghapus akun pemilik ikut menghapus semua data keluarga."
                  : undefined
              }
            />
          </CardContent>
        </Card>
      )}
    </>
  );
}

function describeImpact(household: Awaited<ReturnType<typeof getHouseholdOf>>) {
  if (!household) return "Akun Anda dan akses memantau dana titipan dihapus.";
  if (household.memberRole === "OWNER") {
    return "Seluruh Ruang Keluarga ikut terhapus: aset, saldo, dana titipan, pinjaman, dan fotonya. Unduh datanya dulu di Akun → Langganan & unduh data bila perlu.";
  }
  return `Anda keluar dari Ruang Keluarga ${household.name}. Data keluarga tetap milik pemiliknya.`;
}
