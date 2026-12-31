// Pilihan tahun berupa deretan tombol (kapsul) yang bisa digeser ke samping bila
// banyak. Satu ketukan berpindah tahun, dan semua tahun langsung terlihat. Dipakai di
// "Catatan" (Titipan), tempat satu tahun dimuat sekali.
//
//   <YearTabs value="2026" options={[{ value: "2026", label: "2026" }]} onChange={setYear} label="Pilih tahun" />
//
// Pilihan aktif berlatar hijau muda. Yang aktif otomatis digeser ke tengah baris.

"use client";

import { LoaderCircleIcon } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export type YearOption = { value: string; label: string };

export function YearTabs({
  value,
  options,
  onChange,
  label,
  loading,
}: {
  value: string;
  options: YearOption[];
  onChange: (value: string) => void;
  label: string; // label aksesibilitas deretan tombol
  loading?: boolean; // sedang memuat tahun yang dipilih
}) {
  const activeRef = useRef<HTMLButtonElement>(null);

  // block "nearest": hanya menggeser baris ke samping, halaman tidak ikut bergulir.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [value]);

  return (
    <div
      role="group"
      aria-label={label}
      aria-busy={loading}
      className="-mx-1 flex [scrollbar-width:none] gap-2 overflow-x-auto px-1 py-0.5 [&::-webkit-scrollbar]:hidden"
    >
      {options.map((option) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            ref={isActive ? activeRef : undefined}
            type="button"
            aria-pressed={isActive}
            onClick={() => !isActive && onChange(option.value)}
            className={cn(
              "flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isActive
                ? "border-transparent bg-brand-soft font-semibold text-brand-soft-foreground"
                : "border-border bg-card hover:bg-brand-soft",
            )}
          >
            {isActive && loading && <LoaderCircleIcon className="size-4 animate-spin" />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
