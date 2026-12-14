// Halaman /change-password: wajib dilewati sekali oleh yang masuk dengan password
// sementara. Wajib login, tetapi memakai layout (public) karena menu aplikasi belum
// boleh dibuka.

import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { FirstPasswordForm } from "@/features/auth/components/first-password-form";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { PublicHeading } from "@/features/auth/components/public-heading";
import { requirePasswordChange } from "@/lib/auth/dal";
import { safePath } from "@/lib/safe-path";

export const metadata: Metadata = {
  title: "Buat password Anda",
};

export default function ChangePasswordPage({ searchParams }: PageProps<"/change-password">) {
  return (
    <>
      <PublicHeading title="Buat password Anda">
        Satu langkah lagi. Ganti password sementara dengan password yang mudah Anda ingat.
      </PublicHeading>
      <Suspense fallback={<Skeleton className="h-60 w-full" />}>
        <ChangePasswordContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ChangePasswordContent({ searchParams }: Pick<PageProps<"/change-password">, "searchParams">) {
  const next = safePath((await searchParams).next);
  const { email } = await requirePasswordChange(next);
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        Akun: <strong className="break-all text-foreground">{email}</strong>
      </p>
      <FirstPasswordForm email={email} next={next} />
      <LogoutButton />
    </div>
  );
}
