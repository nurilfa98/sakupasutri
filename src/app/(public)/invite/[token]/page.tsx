// Halaman /invite/[token]: undangan pasangan atau pengamat dana titipan. Bisa
// dibuka sebelum login; yang belum login diarahkan masuk/daftar lalu kembali lagi
// ke sini.

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PublicHeading } from "@/features/auth/components/public-heading";
import { AcceptInvitationForm } from "@/features/invitations/components/accept-form";
import { getInvitationPreview } from "@/features/invitations/queries";
import { getCurrentUser } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { withNext } from "@/lib/safe-path";

export const metadata: Metadata = {
  title: "Undangan",
  robots: { index: false },
  // Token ada di URL: jangan dikirim ke situs lain lewat header Referer.
  referrer: "no-referrer",
};

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      {params.then(({ token }) => (
        <InviteContent token={token} />
      ))}
    </Suspense>
  );
}

async function InviteContent({ token }: { token: string }) {
  const [invitation, user] = await Promise.all([getInvitationPreview(token), getCurrentUser()]);

  if (!invitation || invitation.status !== "OPEN") {
    return (
      <div className="flex flex-col gap-5">
        <PublicHeading title="Undangan tidak berlaku">
          {invitation?.status === "USED"
            ? "Undangan ini sudah diterima. Bila itu Anda, langsung masuk saja."
            : "Undangan ini sudah kedaluwarsa atau dibatalkan. Minta tautan baru ke pengirimnya."}
        </PublicHeading>
        <Button size="lg" nativeButton={false} render={<Link href={user ? "/" : "/login"} />}>
          {user ? "Ke beranda" : "Masuk"}
        </Button>
      </div>
    );
  }

  const next = `/invite/${token}`;
  const inviter = <strong className="text-foreground">{invitation.inviterName}</strong>;
  return (
    <div className="flex flex-col gap-6">
      <PublicHeading title={`Halo, ${invitation.inviteeName}`}>
        {invitation.fundName ? (
          <>
            {inviter} mengajak Anda memantau pemakaian dana titipan{" "}
            <strong className="text-foreground">{invitation.fundName}</strong>. Anda hanya melihat, tidak bisa mengubah.
          </>
        ) : (
          <>
            {inviter} mengajak Anda bergabung ke Ruang Keluarga{" "}
            <strong className="text-foreground">{invitation.householdName}</strong>. Kalian berdua akan melihat semua
            aset satu sama lain.
          </>
        )}
      </PublicHeading>

      {user ? (
        <div className="flex flex-col gap-3">
          {can(user, "finance:use") ? (
            <AcceptInvitationForm token={token} />
          ) : (
            <p className="rounded-xl bg-muted p-4 text-sm">
              Akun admin tidak bisa menerima undangan. Keluar dulu, lalu buka tautan ini dengan akun lain.
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            Anda masuk sebagai <strong className="text-foreground">{user.fullName}</strong> ({user.email}).
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <Button size="lg" nativeButton={false} render={<Link href={withNext("/register", next)} />}>
            Daftar, lalu terima undangan
          </Button>
          <Button size="lg" variant="outline" nativeButton={false} render={<Link href={withNext("/login", next)} />}>
            Saya sudah punya akun
          </Button>
        </div>
      )}
    </div>
  );
}
