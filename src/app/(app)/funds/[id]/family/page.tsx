// Halaman /funds/[id]/family: keluarga yang memantau dana ini dan undangannya.

import { EyeIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageSkeleton } from "@/components/page-skeletons";
import { requireFundManager } from "@/features/households/access";
import { InviteForm } from "@/features/invitations/components/invite-form";
import { PendingInvitations } from "@/features/invitations/components/pending-invitations";
import { ViewerList } from "@/features/invitations/components/viewer-list";
import { listFundViewers, listPendingInvitations } from "@/features/invitations/queries";
import { formatDateTime, formatShortDate } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Keluarga yang memantau",
};

export default function FamilyPage({ params }: PageProps<"/funds/[id]/family">) {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
      <Suspense fallback={<PageSkeleton back />}>
        {params.then(({ id }) => (
          <FamilyContent id={id} />
        ))}
      </Suspense>
    </div>
  );
}

async function FamilyContent({ id }: { id: string }) {
  const { fund, user, household } = await requireFundManager(id);
  const [viewers, invitations] = await Promise.all([
    listFundViewers(fund.id),
    listPendingInvitations(household.id, fund.id),
  ]);

  return (
    <>
      <PageHeader title="Keluarga yang memantau" description={fund.name} backHref={`/funds/${fund.id}`} />
      <ViewerList
        fundId={fund.id}
        viewers={viewers.map((viewer) => ({
          id: viewer.id,
          fullName: viewer.fullName,
          email: viewer.email,
          lastSeenLabel: viewer.lastSeenAt && formatDateTime(viewer.lastSeenAt),
        }))}
      />
      <Button
        variant="outline"
        className="border-transparent bg-brand-soft text-brand-soft-foreground hover:bg-brand-soft hover:text-brand-soft-foreground dark:border-transparent dark:bg-brand-soft dark:hover:bg-brand-soft"
        nativeButton={false}
        render={<Link href={`/shared/${fund.id}`} />}
      >
        <EyeIcon />
        Lihat seperti yang keluarga lihat
      </Button>
      <PendingInvitations
        invitations={invitations.map((invitation) => ({
          id: invitation.id,
          inviteeName: invitation.inviteeName,
          expiresLabel: formatShortDate(invitation.expiresAt),
        }))}
      />
      <Card>
        <CardHeader>
          <CardTitle>Undang keluarga</CardTitle>
          <CardDescription>
            Mereka hanya melihat dana titipan ini. Aset dan saldo Anda berdua tidak pernah terlihat.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <InviteForm fund={{ id: fund.id, name: fund.name }} inviterName={user.fullName} />
        </CardContent>
      </Card>
    </>
  );
}
