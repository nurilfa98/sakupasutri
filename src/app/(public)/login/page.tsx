// Halaman /login: Google (bila diaktifkan) atau email + password.
// ?next=/…   halaman tujuan setelah masuk (misal undangan yang tadi dibuka).
// ?reason=…  penjelasan kenapa user ada di sini (login-notice.tsx).

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { GoogleButton } from "@/features/auth/components/google-button";
import { LoginForm } from "@/features/auth/components/login-form";
import { LoginNotice } from "@/features/auth/components/login-notice";
import { PublicHeading } from "@/features/auth/components/public-heading";
import { InstallAppButton } from "@/features/pwa/components/install-app-button";
import { safePath, withNext } from "@/lib/safe-path";

export const metadata: Metadata = {
  title: "Masuk",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <PublicHeading title="Selamat datang">Masuk untuk melihat keuangan keluarga Anda.</PublicHeading>
      <Suspense fallback={<Skeleton className="h-80 w-full" />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
      <InstallAppButton />
    </>
  );
}

async function LoginContent({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const next = safePath(params.next);
  return (
    <div className="flex flex-col gap-5">
      <LoginNotice reason={typeof params.reason === "string" ? params.reason : undefined} />
      <GoogleButton next={next} />
      <LoginForm next={next} />
      <p className="text-center text-sm text-muted-foreground">
        Belum punya akun?{" "}
        <Link href={withNext("/register", next)} className="font-semibold text-brand-soft-foreground hover:underline">
          Daftar gratis
        </Link>
      </p>
    </div>
  );
}
