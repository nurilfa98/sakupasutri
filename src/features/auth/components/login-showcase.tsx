// Bagian kiri halaman masuk/daftar versi PC (mulai layar lg, ≥1024px). Di HP
// keduanya disembunyikan. Latar hijaunya dipasang di app/(public)/layout.tsx.

import { HandCoinsIcon, HeartHandshakeIcon, ShieldCheckIcon, TrendingUpIcon } from "lucide-react";
import { LogoMark } from "@/components/layout/logo-mark";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/brand";
import { CompanyCopyright } from "./company-copyright";

// Manfaat utama aplikasi. Ikonnya mengikuti menu terkait di dalam aplikasi
// (Ruang Keluarga, Titipan, hak akses); tren aset memakai ikon grafik naik.
const POINTS = [
  { icon: HeartHandshakeIcon, text: "Kelola aset pasutri secara transparan" },
  { icon: TrendingUpIcon, text: "Catat dan evaluasi perkembangan aset Anda per bulan" },
  { icon: HandCoinsIcon, text: "Dana titipan keluarga dicatat terpisah: uang masuk, uang keluar, dan pinjaman" },
  { icon: ShieldCheckIcon, text: "Keluarga bisa memantau dana titipan, aset pribadi Anda tetap tertutup" },
];

export function LoginBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 hidden lg:block">
      <div aria-hidden className="absolute -top-40 -left-40 size-128 rounded-full bg-white/10 blur-3xl" />
      <div aria-hidden className="absolute -right-32 -bottom-32 size-128 rounded-full bg-trust/20 blur-3xl" />
      <CompanyCopyright className="absolute inset-x-0 bottom-6 z-10 mx-auto max-w-6xl px-12 text-xs text-hero-muted" />
    </div>
  );
}

export function LoginShowcase() {
  return (
    <section className="hidden max-w-lg flex-col gap-8 text-hero-foreground lg:flex">
      <div>
        <span className="flex size-20 items-center justify-center rounded-3xl bg-[#FDF0DA]">
          <LogoMark className="size-14" />
        </span>
        <p className="mt-6 text-5xl font-extrabold tracking-tight xl:text-6xl">{PRODUCT_NAME}</p>
        <p className="mt-3 text-lg font-semibold text-hero-trust">{PRODUCT_TAGLINE}</p>
      </div>
      <ul className="flex flex-col gap-3">
        {POINTS.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-3 text-base leading-relaxed">
            <Icon className="mt-1 size-5 shrink-0 text-hero-trust" />
            {text}
          </li>
        ))}
      </ul>
    </section>
  );
}
