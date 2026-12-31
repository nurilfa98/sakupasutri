// Bagian yang bisa dibuka-tutup: kepala berupa kapsul putih berborder (judul, keterangan
// jumlah, panah) dan isinya meluncur membuka/menutup. Dipakai untuk "Catatan" per
// bulan di Titipan, "Saldo per bulan" per tahun dan "Aset yang sudah ditutup" di Aset.
//
// Tak terkendali: <CollapsibleSection title="..." meta="3 aset" defaultOpen>...</CollapsibleSection>
// Terkendali    : tambahkan `open` + `onOpenChange` bila pemanggil perlu menutup/membukanya.
//
// Isinya selalu terpasang (hanya `inert` saat tertutup) supaya animasi tinggi
// 0fr ↔ 1fr berjalan dan state di dalamnya tidak hilang.

"use client";

import { ChevronDownIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function CollapsibleSection({
  title,
  meta,
  open,
  defaultOpen = false,
  onOpenChange,
  children,
}: {
  title: ReactNode;
  meta?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
}) {
  const [inner, setInner] = useState(defaultOpen);
  const isOpen = open ?? inner;

  function toggle() {
    setInner(!isOpen);
    onOpenChange?.(!isOpen);
  }

  return (
    <section className="flex flex-col">
      <button
        type="button"
        onClick={toggle}
        aria-expanded={isOpen}
        className="flex min-h-12 w-full items-center gap-2 rounded-2xl border bg-card px-4 text-left shadow-xs transition-colors outline-none hover:bg-brand-soft focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex-1 font-bold">{title}</span>
        {meta && <span className="text-xs text-muted-foreground">{meta}</span>}
        <ChevronDownIcon
          className={cn(
            "size-5 shrink-0 transition-transform duration-500 motion-reduce:transition-none",
            isOpen && "rotate-180",
          )}
        />
      </button>
      <div
        inert={!isOpen}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-500 ease-in-out motion-reduce:transition-none",
          isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="pt-2">{children}</div>
        </div>
      </div>
    </section>
  );
}
