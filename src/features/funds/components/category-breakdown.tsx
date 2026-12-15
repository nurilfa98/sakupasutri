// Kartu total uang keluar per kategori (pengelola dan keluarga besar memakai kartu
// yang sama). Mengeklik kategori menyaring daftar Catatan langsung di browser,
// tanpa membuka halaman atau query ulang, seperti kolom cari catatan. Mengeklik
// kategori yang sama lagi melepas saringannya.
//
// Kartu dan daftar berada di kolom berbeda, jadi pilihannya disimpan di
// <CategoryFilterProvider> yang membungkus keduanya. Provider yang sama juga
// memegang pilihan tahun: mengganti tahun memuat ulang halaman dengan ?tahun=
// (data diambil lagi dari database), sementara tampilan lama tetap terlihat.

"use client";

import { CalendarIcon, ChevronDownIcon, LoaderCircleIcon, XIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useState, useTransition, type ReactNode } from "react";
import { Money } from "@/components/money";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { FUND_CATEGORY_LABELS, type FundCategory } from "../constants";

export const ENTRIES_ANCHOR = "catatan";

type CategoryFilter = {
  category: FundCategory | null;
  toggle: (category: FundCategory) => void;
  clear: () => void;
  changePeriod: (period: string) => void;
  loading: boolean; // sedang memuat tahun lain
};

const CategoryFilterContext = createContext<CategoryFilter | null>(null);

export function CategoryFilterProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, startTransition] = useTransition();
  const [category, setCategory] = useState<FundCategory | null>(null);
  const value: CategoryFilter = {
    category,
    toggle: (next) => setCategory((current) => (current === next ? null : next)),
    clear: () => setCategory(null),
    changePeriod: (period) => {
      // Kategori tahun lama belum tentu ada di tahun baru.
      setCategory(null);
      startTransition(() => router.replace(`${pathname}?tahun=${period}`, { scroll: false }));
    },
    loading,
  };
  return <CategoryFilterContext.Provider value={value}>{children}</CategoryFilterContext.Provider>;
}

export function useCategoryFilter(): CategoryFilter {
  const value = useContext(CategoryFilterContext);
  if (!value) throw new Error("useCategoryFilter harus di dalam CategoryFilterProvider");
  return value;
}

// Judul daftar Catatan dengan pilihan tahun di kanan; saat tersaring muncul label
// kategori dengan tombol lepas.
export function EntriesHeading({
  periods,
  selected,
}: {
  periods: { value: string; label: string }[];
  selected: string;
}) {
  const { category, clear, changePeriod, loading } = useCategoryFilter();
  const selectedLabel = periods.find((period) => period.value === selected)?.label ?? selected;
  return (
    <div className="flex min-h-9 items-center justify-between gap-3 px-1">
      <h2 className="text-lg font-bold">Catatan</h2>
      <div className="flex items-center gap-2">
        {category && (
          <button
            type="button"
            onClick={clear}
            className="flex min-h-9 items-center gap-1.5 rounded-full bg-brand-soft px-3 text-sm font-semibold text-brand-soft-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {FUND_CATEGORY_LABELS[category]}
            <XIcon className="size-4" aria-label="Lepas saringan" />
          </button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                className="border-transparent bg-brand-soft text-brand-soft-foreground hover:bg-brand-soft hover:text-brand-soft-foreground aria-expanded:bg-brand-soft dark:border-transparent dark:bg-brand-soft dark:hover:bg-brand-soft"
                aria-label="Pilih tahun catatan"
              />
            }
          >
            {loading ? <LoaderCircleIcon className="animate-spin" /> : <CalendarIcon />}
            {selectedLabel}
            <ChevronDownIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuRadioGroup
              value={selected}
              onValueChange={(value) => value !== selected && changePeriod(value)}
            >
              {periods.map((period) => (
                <DropdownMenuRadioItem key={period.value} value={period.value} closeOnClick>
                  {period.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}

export function CategoryBreakdown({
  title,
  categories,
}: {
  title: string;
  categories: { category: FundCategory; amount: number }[];
}) {
  const { category: active, toggle, loading } = useCategoryFilter();

  function select(category: FundCategory) {
    toggle(category);
    // Tunggu daftar selesai disaring, lalu arahkan layar ke Catatan (HP dan desktop).
    requestAnimationFrame(() => {
      document.getElementById(ENTRIES_ANCHOR)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  return (
    <section className={cn("flex flex-col gap-2 transition-opacity", loading && "opacity-50")} aria-busy={loading}>
      <h2 className="px-1 font-bold">{title}</h2>
      <ul className="flex flex-col divide-y overflow-hidden rounded-2xl border bg-card">
        {categories.map(({ category, amount }) => {
          const isActive = category === active;
          return (
            <li key={category}>
              <button
                type="button"
                onClick={() => select(category)}
                aria-pressed={isActive}
                className={cn(
                  "flex min-h-14 w-full flex-col gap-1.5 px-4 py-3 text-left outline-none hover:bg-brand-soft focus-visible:bg-brand-soft",
                  isActive && "bg-brand-soft text-brand-soft-foreground",
                )}
              >
                <span className="flex w-full flex-wrap justify-between gap-x-3">
                  <span className={cn(isActive && "font-semibold")}>{FUND_CATEGORY_LABELS[category]}</span>
                  <Money value={amount} className="font-bold" />
                </span>
                <span className="h-2.5 w-full rounded-r-sm bg-muted" aria-hidden>
                  <span
                    className="block h-full min-w-1 rounded-r-sm bg-brand"
                    style={{ width: `${(amount / categories[0].amount) * 100}%` }}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
