// Halaman /reset-password?token=…: dibuka dari email lupa password.

import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { PublicHeading } from "@/features/auth/components/public-heading";
import { ResetPasswordForm } from "@/features/auth/components/reset-password-form";

export const metadata: Metadata = {
  title: "Buat password baru",
  // Token ada di URL: jangan dikirim ke situs lain lewat header Referer.
  referrer: "no-referrer",
};

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <>
      <PublicHeading title="Buat password baru">
        Setelah disimpan, akun Anda keluar dari semua perangkat dan masuk lagi dengan password baru.
      </PublicHeading>
      <Suspense fallback={<Skeleton className="h-60 w-full" />}>
        <ResetPasswordContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ResetPasswordContent({ searchParams }: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  return <ResetPasswordForm token={typeof token === "string" ? token : ""} />;
}
