// Kartu total uang keluar per kategori (pengelola dan keluarga besar memakai kartu
// yang sama). Mengeklik kategori menyaring daftar Catatan langsung di browser,
// tanpa membuka halaman atau query ulang, seperti kolom cari catatan. Mengeklik
// kategori yang sama lagi melepas saringannya.
//
// Kartu dan daftar berada di kolom berbeda, jadi pilihannya disimpan di
// <CategoryFilterProvider> yang membungkus keduanya.

"use client";

import { XIcon } from "lucide-react";
import { createContext, useContext, useState, type ReactNode } from "react";
import { Money } from "@/components/money";
import { cn } from "@/lib/utils";
import { FUND_CATEGORY_LABELS, type FundCategory } from "../constants";

export const ENTRIES_ANCHOR = "catatan";

type CategoryFilter = { category: FundCategory | null; toggle: (category: FundCategory) => void; clear: () => void };

const CategoryFilterContext = createContext<CategoryFilter | null>(null);

export function CategoryFilterProvider({ children }: { children: ReactNode }) {
  const [category, setCategory] = useState<FundCategory | null>(null);
  const value: CategoryFilter = {
    category,
    toggle: (next) => setCategory((current) => (current === next ? null : next)),
    clear: () => setCategory(null),
  };
  return <CategoryFilterContext.Provider value={value}>{children}</CategoryFilterContext.Provider>;
}

export function useCategoryFilter(): CategoryFilter {
  const value = useContext(CategoryFilterContext);
  if (!value) throw new Error("useCategoryFilter harus di dalam CategoryFilterProvider");
  return value;
}

// Judul daftar Catatan; saat tersaring muncul label kategori dengan tombol lepas.
export function EntriesHeading() {
  const { category, clear } = useCategoryFilter();
  return (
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
  );
}

export function CategoryBreakdown({
  title,
  categories,
}: {
  title: string;
  categories: { category: FundCategory; amount: number }[];
}) {
  const { category: active, toggle } = useCategoryFilter();

  function select(category: FundCategory) {
    toggle(category);
    // Tunggu daftar selesai disaring, lalu arahkan layar ke Catatan (HP dan desktop).
    requestAnimationFrame(() => {
      document.getElementById(ENTRIES_ANCHOR)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  return (
    <section className="flex flex-col gap-2">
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
