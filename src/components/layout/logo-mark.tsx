// Logo SakuPasutri: dua lingkaran yang berpadu (suami & istri) di dalam satu
// saku berjahit. Gambarnya sama dengan ikon aplikasi di layar HP
// (src/app/icon.svg); kalau logo diubah, ubah keduanya lalu jalankan
// `pnpm icons:generate`.
//
// Ukuran diatur lewat className (misal "size-9").

import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("shrink-0", className)}>
      <circle cx="12" cy="10" r="7" fill="#F4A28C" />
      <circle cx="20" cy="10" r="7" fill="#F7D9A8" />
      <path d="M3 12h26v9a9 9 0 0 1-9 9h-8a9 9 0 0 1-9-9z" fill="#0F766E" />
      <path d="M8 17h16" stroke="#FFFFFF" strokeWidth="1.6" strokeDasharray="2.5 2.5" fill="none" />
    </svg>
  );
}
