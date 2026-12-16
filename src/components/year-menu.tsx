// Pilihan tahun berbentuk tombol putih berborder (seperti kartu) yang membuka menu.
// Dipakai di "Saldo per bulan" (Aset) dan "Catatan" (Titipan).
//
//   <YearMenu value="2026" options={[{ value: "2026", label: "2026" }]} onChange={setYear} label="Pilih tahun" />
//
// Menu selebar teks pilihannya. Pilihan aktif ditandai latar hijau muda (tanpa
// ceklis), sama dengan sorotan saat dihover.

"use client";

import { CalendarIcon, ChevronDownIcon, LoaderCircleIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export type YearOption = { value: string; label: string };

export function YearMenu({
  value,
  options,
  onChange,
  label,
  loading,
}: {
  value: string;
  options: YearOption[];
  onChange: (value: string) => void;
  label: string; // label aksesibilitas tombol
  loading?: boolean;
}) {
  const selectedLabel = options.find((option) => option.value === value)?.label ?? value;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            aria-label={label}
            className="border-border bg-card hover:bg-brand-soft aria-expanded:bg-card dark:border-border dark:bg-card dark:hover:bg-brand-soft dark:aria-expanded:bg-card"
          />
        }
      >
        {loading ? <LoaderCircleIcon className="animate-spin" /> : <CalendarIcon />}
        {selectedLabel}
        <ChevronDownIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-fit min-w-0">
        <DropdownMenuRadioGroup value={value} onValueChange={(next) => next !== value && onChange(next)}>
          {options.map((option) => (
            <DropdownMenuRadioItem
              key={option.value}
              value={option.value}
              closeOnClick
              className="px-3 py-1.5 data-checked:bg-brand-soft data-checked:font-semibold data-checked:text-brand-soft-foreground [&_[data-slot=dropdown-menu-radio-item-indicator]]:hidden"
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
