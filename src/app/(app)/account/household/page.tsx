// Halaman /account/household: anggota Ruang Keluarga, undang pasangan, ganti nama.

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ListSkeleton } from "@/components/page-skeletons";
import { requireHousehold } from "@/features/households/access";
import { RemoveMemberButton, RenameHouseholdForm } from "@/features/households/components/household-forms";
import { MEMBER_ROLE_LABELS, SPOUSE_LABELS } from "@/features/households/constants";
import { listHouseholdMembers } from "@/features/households/queries";
import { InviteForm } from "@/features/invitations/components/invite-form";
import { PendingInvitations } from "@/features/invitations/components/pending-invitations";
import { listPendingInvitations } from "@/features/invitations/queries";
import { formatShortDate } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Ruang Keluarga",
};

export default function HouseholdPage() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <PageHeader title="Ruang Keluarga" backHref="/account" />
      <Suspense fallback={<ListSkeleton />}>
        <HouseholdContent />
      </Suspense>
    </div>
  );
}

async function HouseholdContent() {
  const { user, household } = await requireHousehold();
  const [members, invitations] = await Promise.all([
    listHouseholdMembers(household.id),
    listPendingInvitations(household.id, null),
  ]);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Anggota</CardTitle>
          <CardDescription>Suami dan istri melihat semua data satu sama lain.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {members.map((member) => {
              const isSelf = member.userId === user.id;
              const removable = member.memberRole === "MEMBER" && (isSelf || household.memberRole === "OWNER");
              return (
                <li key={member.userId} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">
                      {member.fullName} {isSelf && <span className="font-normal text-muted-foreground">(Anda)</span>}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {SPOUSE_LABELS[member.spouse]} · {MEMBER_ROLE_LABELS[member.memberRole]} · {member.email}
                    </p>
                  </div>
                  {removable && (
                    <RemoveMemberButton userId={member.userId} fullName={member.fullName} isSelf={isSelf} />
                  )}
                </li>
              );
            })}
          </ul>
        </CardContent>
      </Card>

      {members.length < 2 && (
        <Card>
          <CardHeader>
            <CardTitle>Undang pasangan</CardTitle>
            <CardDescription>
              Hanya untuk suami atau istri Anda. Untuk keluarga besar, undang dari halaman{" "}
              <Link href="/funds" className="font-semibold text-brand-soft-foreground hover:underline">
                Titipan
              </Link>{" "}
              supaya mereka tidak melihat aset Anda.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <PendingInvitations
              invitations={invitations.map((invitation) => ({
                id: invitation.id,
                inviteeName: invitation.inviteeName,
                expiresLabel: formatShortDate(invitation.expiresAt),
              }))}
            />
            <InviteForm inviterName={user.fullName} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Nama</CardTitle>
        </CardHeader>
        <CardContent>
          <RenameHouseholdForm key={household.name} name={household.name} />
        </CardContent>
      </Card>
    </>
  );
}
