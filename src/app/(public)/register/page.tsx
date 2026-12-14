// Halaman /register: daftar gratis dengan Google atau email.

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { GoogleButton } from "@/features/auth/components/google-button";
import { PublicHeading } from "@/features/auth/components/public-heading";
import { RegisterForm } from "@/features/auth/components/register-form";
import { safePath, withNext } from "@/lib/safe-path";

export const metadata: Metadata = {
  title: "Daftar",
};

export default function RegisterPage({ searchParams }: PageProps<"/register">) {
  return (
    <>
      <PublicHeading title="Buat akun">Gratis, dan hanya butuh satu menit.</PublicHeading>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <RegisterContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function RegisterContent({ searchParams }: Pick<PageProps<"/register">, "searchParams">) {
  const next = safePath((await searchParams).next);
  return (
    <div className="flex flex-col gap-5">
      <GoogleButton next={next} />
      <RegisterForm next={next} />
      <p className="text-center text-sm text-muted-foreground">
        Sudah punya akun?{" "}
        <Link href={withNext("/login", next)} className="font-semibold text-brand-soft-foreground hover:underline">
          Masuk
        </Link>
      </p>
    </div>
  );
}
