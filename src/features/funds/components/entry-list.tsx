// Daftar catatan dana titipan untuk satu tahun (dipilih di <EntriesHeading>),
// dikelompokkan per bulan yang bisa dilipat, dengan pencarian dan tombol
// "Tampilkan sisanya" per bulan. Dipakai pengelola (baris bisa diklik untuk diubah) dan
// keluarga besar (hanya membaca, `large` = huruf lebih besar).

"use client";

import {
  ArrowDownLeftIcon,
  CarIcon,
  ChevronDownIcon,
  EllipsisIcon,
  GraduationCapIcon,
  HammerIcon,
  HandCoinsIcon,
  HandHeartIcon,
  HeartPulseIcon,
  PaperclipIcon,
  PartyPopperIcon,
  ReceiptTextIcon,
  SearchIcon,
  Undo2Icon,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Money } from "@/components/money";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { FundCategory } from "../constants";
import type { FundEntry } from "../entries";
import { useCategoryFilter } from "./category-breakdown";

// Catatan yang tampil lebih dulu di tiap bulan (dan di "Tanpa tanggal").
const GROUP_SIZE = 10;

const CATEGORY_ICONS: Record<FundCategory, LucideIcon> = {
  RENOVATION: HammerIcon,
  VEHICLE: CarIcon,
  EDUCATION: GraduationCapIcon,
  EVENT: PartyPopperIcon,
  HEALTH: HeartPulseIcon,
  AID: HandHeartIcon,
  DEBT: ReceiptTextIcon,
  OTHER: EllipsisIcon,
};

const KIND_ICONS = { IN: ArrowDownLeftIcon, LOAN: HandCoinsIcon, REPAYMENT: Undo2Icon };

export function EntryList({ entries, large }: { entries: FundEntry[]; large?: boolean }) {
  const { category, loading } = useCategoryFilter();
  const [query, setQuery] = useState("");
  // Bulan yang sudah ditampilkan penuh (lewat "Tampilkan sisanya").
  const [expanded, setExpanded] = useState<string[]>([]);
  // Buka/tutup pilihan pengguna per bulan; yang belum dipilih mengikuti bawaan.
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [shownCategory, setShownCategory] = useState(category);

  // Pindah kategori: semua bulan kembali ke keadaan bawaan (pencarian tetap).
  if (shownCategory !== category) {
    setShownCategory(category);
    setExpanded([]);
    setOpened({});
  }

  // Hanya uang keluar dengan kategori itu; data lama tanpa kategori dihitung "Lainnya",
  // sama seperti spendingByCategory.
  const scoped = category
    ? entries.filter((entry) => entry.kind === "OUT" && (entry.category ?? "OTHER") === category)
    : entries;
  const keyword = query.trim().toLowerCase();
  const found = keyword
    ? scoped.filter((entry) => `${entry.title} ${entry.detail}`.toLowerCase().includes(keyword))
    : scoped;
  // `found` sudah terurut terbaru dulu dan "Tanpa tanggal" di akhir, jadi satu
  // bulan selalu berurutan dan cukup dikelompokkan lewat entri sebelumnya.
  const months: { label: string; entries: FundEntry[] }[] = [];
  for (const entry of found) {
    const month = months.at(-1);
    if (month?.label === entry.groupLabel) month.entries.push(entry);
    else months.push({ label: entry.groupLabel, entries: [entry] });
  }

  // Bawaan: hanya bulan terbaru yang terbuka. Saat mencari atau memfilter kategori
  // semuanya terbuka supaya hasil tidak tersembunyi.
  const filtering = category !== null || keyword !== "";
  const isOpen = (label: string) => opened[label] ?? (filtering || label === months[0]?.label);

  return (
    <div className={cn("flex flex-col gap-4 transition-opacity", loading && "opacity-50")} aria-busy={loading}>
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setExpanded([]);
            setOpened({});
          }}
          placeholder="Cari catatan"
          aria-label="Cari catatan"
          className="pl-10"
        />
      </div>
      {found.length === 0 && (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {keyword ? "Tidak ada catatan yang cocok." : "Belum ada catatan di periode ini."}
        </p>
      )}
      {months.map((month) => {
        const open = isOpen(month.label);
        const full = expanded.includes(month.label);
        const shown = full ? month.entries : month.entries.slice(0, GROUP_SIZE);
        const rest = month.entries.length - shown.length;
        return (
          <section key={month.label} className="flex flex-col">
            <button
              type="button"
              onClick={() => setOpened((current) => ({ ...current, [month.label]: !open }))}
              aria-expanded={open}
              className={cn(
                "flex min-h-12 w-full items-center gap-2 rounded-2xl border px-4 text-left shadow-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                "bg-card hover:bg-brand-soft",
              )}
            >
              <span className="flex-1 font-bold">{month.label}</span>
              <span className="text-sm text-muted-foreground">{month.entries.length} catatan</span>
              <ChevronDownIcon
                className={cn(
                  "size-5 shrink-0 transition-transform duration-500 motion-reduce:transition-none",
                  open && "rotate-180",
                )}
              />
            </button>
            {/* Selalu terpasang supaya buka-tutupnya bisa dianimasikan (tinggi 0fr ↔ 1fr). */}
            <div
              inert={!open}
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-500 ease-in-out motion-reduce:transition-none",
                open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="min-h-0 overflow-hidden">
                <div className="flex flex-col gap-2 pt-2">
                  <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                    {shown.map((entry) => (
                      <EntryRow key={`${entry.kind}-${entry.id}`} entry={entry} large={large} />
                    ))}
                  </ul>
                  {rest > 0 && (
                    <Button variant="outline" onClick={() => setExpanded((current) => [...current, month.label])}>
                      Tampilkan sisanya ({rest})
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

function EntryRow({ entry, large }: { entry: FundEntry; large?: boolean }) {
  const Icon = entry.kind === "OUT" ? CATEGORY_ICONS[entry.category ?? "OTHER"] : KIND_ICONS[entry.kind];
  return (
    <li className="relative flex items-center gap-3 px-4 py-3 hover:bg-brand-soft">
      <span
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-xl",
          entry.amount > 0 ? "bg-brand-soft text-brand-soft-foreground" : "bg-trust-soft text-trust-soft-foreground",
        )}
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        {entry.editHref ? (
          <Link
            href={entry.editHref}
            data-row
            className="block font-semibold break-words outline-none after:absolute after:inset-0 focus-visible:underline"
          >
            {entry.title}
          </Link>
        ) : (
          <p className={cn("font-semibold break-words", large && "text-lg leading-snug")}>{entry.title}</p>
        )}
        <p className={cn("text-muted-foreground", !large && "text-sm")}>
          {[entry.dateLabel, entry.detail].filter(Boolean).join(" · ")}
        </p>
        {entry.proofHref && (
          <a
            href={entry.proofHref}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "relative z-1 inline-flex min-h-8 items-center gap-1 font-semibold text-brand-soft-foreground hover:underline",
              !large && "text-sm",
            )}
          >
            <PaperclipIcon className="size-4" />
            Lihat bukti
          </a>
        )}
      </div>
      <Money
        value={entry.amount}
        signed
        className={cn("shrink-0 font-bold", large && "text-lg", entry.amount > 0 && "text-gain")}
      />
    </li>
  );
}
