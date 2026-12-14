// Halaman /forgot-password: meminta tautan buat password baru lewat email.

import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";
import { PublicHeading } from "@/features/auth/components/public-heading";

export const metadata: Metadata = {
  title: "Lupa password",
};

export default function ForgotPasswordPage() {
  return (
    <>
      <PublicHeading title="Lupa password">
        Tulis email akun Anda. Kami kirim tautan untuk membuat password baru.
      </PublicHeading>
      <ForgotPasswordForm />
      <p className="text-center text-sm text-muted-foreground">
        Belum punya akun?{" "}
        <Link href="/register" className="font-semibold text-brand-soft-foreground hover:underline">
          Daftar gratis
        </Link>
      </p>
      <Link href="/login" className="text-center text-sm font-semibold text-brand-soft-foreground hover:underline">
        Kembali ke halaman masuk
      </Link>
    </>
  );
}
