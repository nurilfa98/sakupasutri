// Daftar catatan dana titipan untuk satu tahun (dipilih di <EntriesHeading>),
// dikelompokkan per bulan yang bisa dilipat, dengan pencarian dan tombol
// "Tampilkan N lainnya" per bulan. Dipakai pengelola (baris bisa diklik untuk diubah) dan
// keluarga besar (hanya membaca). Ukuran huruf baris mengikuti daftar aset.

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
import { CollapsibleSection } from "@/components/collapsible-section";
import { Money } from "@/components/money";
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

export function EntryList({ entries }: { entries: FundEntry[] }) {
  const { category, loading } = useCategoryFilter();
  const [query, setQuery] = useState("");
  // Bulan yang sudah ditampilkan penuh (lewat "Tampilkan N lainnya").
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
          <CollapsibleSection
            key={month.label}
            title={month.label}
            meta={`${month.entries.length} catatan`}
            open={open}
            onOpenChange={(next) => setOpened((current) => ({ ...current, [month.label]: next }))}
          >
            <div className="flex flex-col gap-2">
              <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
                {shown.map((entry) => (
                  <EntryRow key={`${entry.kind}-${entry.id}`} entry={entry} />
                ))}
                {/* Baris penutup di dalam kartu, bukan tombol terpisah di bawahnya. */}
                {rest > 0 && (
                  <li>
                    <button
                      type="button"
                      onClick={() => setExpanded((current) => [...current, month.label])}
                      className="flex min-h-12 w-full items-center justify-center gap-1.5 text-sm font-semibold text-brand-soft-foreground outline-none hover:bg-brand-soft focus-visible:bg-brand-soft"
                    >
                      Tampilkan {rest} lainnya
                      <ChevronDownIcon className="size-4" />
                    </button>
                  </li>
                )}
              </ul>
            </div>
          </CollapsibleSection>
        );
      })}
    </div>
  );
}

function EntryRow({ entry }: { entry: FundEntry }) {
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
            className="block text-sm font-semibold break-words outline-none after:absolute after:inset-0 focus-visible:underline"
          >
            {entry.title}
          </Link>
        ) : (
          <p className="text-sm font-semibold break-words">{entry.title}</p>
        )}
        <p className="text-xs text-muted-foreground">{[entry.dateLabel, entry.detail].filter(Boolean).join(" · ")}</p>
        {entry.proofHref && (
          <a
            href={entry.proofHref}
            target="_blank"
            rel="noopener noreferrer"
            className="relative z-1 inline-flex min-h-8 items-center gap-1 text-xs font-semibold text-brand-soft-foreground hover:underline"
          >
            <PaperclipIcon className="size-3.5" />
            Lihat bukti
          </a>
        )}
      </div>
      <Money
        value={entry.amount}
        signed
        className={cn("shrink-0 text-sm font-bold", entry.amount > 0 && "text-gain")}
      />
    </li>
  );
}
