// Layout halaman di luar aplikasi: masuk, daftar, lupa password, undangan, dan
// penggantian password sementara. Folder (public) adalah route group, jadi tidak
// masuk ke URL.
//
// - PC (≥1024px): latar hijau, info produk di kiri, isi halaman di kartu kanan.
// - HP/tablet: logo di atas, isi memenuhi layar.

import Link from "next/link";
import { LogoMark } from "@/components/layout/logo-mark";
import { LoginBackdrop, LoginShowcase } from "@/features/auth/components/login-showcase";
import { COMPANY_NAME, COPYRIGHT_YEAR, PRODUCT_NAME } from "@/lib/brand";
import { APP_VERSION_LABEL } from "@/lib/version";

export default function PublicLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="relative flex min-h-svh bg-background lg:items-center lg:overflow-hidden lg:bg-hero">
      <LoginBackdrop />
      <div className="relative mx-auto flex w-full max-w-6xl flex-col lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-16 lg:px-12 lg:py-20 xl:gap-24">
        <LoginShowcase />
        <main className="flex flex-1 flex-col items-center justify-center p-6 md:p-10 lg:rounded-3xl lg:bg-card lg:shadow-2xl">
          <div className="flex w-full max-w-sm flex-col gap-7 lg:w-96">
            <Link href="/login" className="flex items-center gap-3 self-center lg:hidden">
              <LogoMark className="size-12" />
              <span className="text-2xl font-extrabold tracking-tight">{PRODUCT_NAME}</span>
            </Link>
            {children}
            <p className="text-center text-xs text-muted-foreground lg:hidden">
              © {COPYRIGHT_YEAR} {COMPANY_NAME}. {APP_VERSION_LABEL}
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
