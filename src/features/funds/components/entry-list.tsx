// Daftar catatan dana titipan, dikelompokkan per bulan, dengan pencarian dan
// tombol "Tampilkan lagi". Dipakai pengelola (baris bisa diklik untuk diubah) dan
// keluarga besar (hanya membaca, `large` = huruf lebih besar).

"use client";

import {
  ArrowDownLeftIcon,
  CarIcon,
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

const PAGE_SIZE = 20;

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
  const { category } = useCategoryFilter();
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [shownCategory, setShownCategory] = useState(category);

  // Pindah kategori: mulai lagi dari halaman pertama (pencarian tetap).
  if (shownCategory !== category) {
    setShownCategory(category);
    setLimit(PAGE_SIZE);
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
  const visible = found.slice(0, limit);
  const groups: { label: string; entries: FundEntry[] }[] = [];
  for (const entry of visible) {
    const group = groups.at(-1);
    if (group?.label === entry.groupLabel) group.entries.push(entry);
    else groups.push({ label: entry.groupLabel, entries: [entry] });
  }

  return (
    <div className="flex flex-col gap-4">
      {entries.length > 8 && (
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari catatan"
            aria-label="Cari catatan"
            className="pl-10"
          />
        </div>
      )}
      {found.length === 0 && (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {keyword ? "Tidak ada catatan yang cocok." : "Belum ada catatan."}
        </p>
      )}
      {groups.map((group) => (
        <section key={group.label} className="flex flex-col gap-2">
          <h3 className="px-1 text-sm font-bold text-muted-foreground">{group.label}</h3>
          <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
            {group.entries.map((entry) => (
              <EntryRow key={`${entry.kind}-${entry.id}`} entry={entry} large={large} />
            ))}
          </ul>
        </section>
      ))}
      {found.length > limit && (
        <Button variant="outline" size="lg" onClick={() => setLimit((current) => current + PAGE_SIZE)}>
          Tampilkan lagi ({found.length - limit})
        </Button>
      )}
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
