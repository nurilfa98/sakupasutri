// Kartu total uang keluar per kategori (pengelola dan keluarga besar memakai kartu
// yang sama): total di kepala, satu batang bertingkat, dan legenda tiga kolom. Mengetuk
// kategori di legenda menyaring daftar Catatan langsung di browser,
// tanpa membuka halaman atau query ulang, seperti kolom cari catatan. Mengeklik
// kategori yang sama lagi melepas saringannya.
//
// Kartu dan daftar berada di kolom berbeda, jadi pilihannya disimpan di
// <CategoryFilterProvider> yang membungkus keduanya. Provider yang sama juga
// memegang pilihan tahun: mengganti tahun memuat ulang halaman dengan ?tahun=
// (data diambil lagi dari database), sementara tampilan lama tetap terlihat.

"use client";

import { XIcon } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useState, useTransition, type ReactNode } from "react";
import { Money } from "@/components/money";
import { YearTabs } from "@/components/year-tabs";
import { cn } from "@/lib/utils";
import { FUND_CATEGORY_LABELS, type FundCategory } from "../constants";

export const ENTRIES_ANCHOR = "catatan";

// Lima kategori terbesar punya warna sendiri (sama dengan komposisi di halaman Aset);
// sisanya abu-abu. Warna hanya pembeda, nama dan nominal selalu tertulis.
const SEGMENT_COLORS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"];
const REST_COLOR = "bg-muted-foreground/40";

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

// Judul daftar Catatan dengan deretan tombol tahun di bawahnya; saat tersaring muncul
// label kategori dengan tombol lepas di sebelah judul.
export function EntriesHeading({
  periods,
  selected,
}: {
  periods: { value: string; label: string }[];
  selected: string;
}) {
  const { category, clear, changePeriod, loading } = useCategoryFilter();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex min-h-9 items-center justify-between gap-3 px-1">
        <h2 className="font-bold">Catatan</h2>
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
      </div>
      <YearTabs
        value={selected}
        options={periods}
        onChange={changePeriod}
        label="Pilih tahun catatan"
        loading={loading}
      />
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
  const total = categories.reduce((sum, item) => sum + item.amount, 0);
  const colorOf = (index: number) => SEGMENT_COLORS[index] ?? REST_COLOR;

  function select(category: FundCategory) {
    toggle(category);
    // Tunggu daftar selesai disaring, lalu arahkan layar ke Catatan (HP dan desktop).
    requestAnimationFrame(() => {
      document.getElementById(ENTRIES_ANCHOR)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  return (
    <section
      className={cn("flex flex-col gap-3 rounded-2xl border bg-card p-4 transition-opacity", loading && "opacity-50")}
      aria-busy={loading}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <h2 className="font-bold">{title}</h2>
        <Money value={total} className="font-extrabold" />
      </div>
      {/* Batang hanya gambaran; yang bisa diketuk adalah legenda di bawahnya. */}
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {categories.map(({ category, amount }, index) => (
          <span
            key={category}
            className={cn("transition-opacity", colorOf(index), active && active !== category && "opacity-25")}
            style={{ flexGrow: amount, flexBasis: 0, minWidth: 4 }}
          />
        ))}
      </div>
      <ul className="-mx-2 grid grid-cols-3 gap-x-1 gap-y-0.5">
        {categories.map(({ category, amount }, index) => {
          const isActive = category === active;
          return (
            <li key={category} className="min-w-0">
              <button
                type="button"
                onClick={() => select(category)}
                aria-pressed={isActive}
                className={cn(
                  "flex min-h-12 w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left outline-none hover:bg-brand-soft focus-visible:bg-brand-soft",
                  isActive && "bg-brand-soft text-brand-soft-foreground",
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-1.5">
                    <span className={cn("size-2.5 shrink-0 rounded-full", colorOf(index))} aria-hidden />
                    <span className={cn("truncate text-xs", isActive && "font-semibold")}>
                      {FUND_CATEGORY_LABELS[category]}
                    </span>
                  </span>
                  <Money value={amount} compact className="text-sm font-bold" />
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
