// Isian "Catat saldo" untuk satu bulan. Isinya hanya aset sendiri dan aset bersama
// (disaring halamannya), masing-masing pemilik (Suami / Istri / Bersama)
// punya tab dan tombol simpan sendiri, supaya angka bawaan pasangan yang belum
// diperiksa tidak ikut tersimpan.
//
// Angka awal = saldo yang sudah tersimpan, atau saldo bulan sebelumnya. State
// hanya menyimpan isian yang diubah user; begitu tersimpan, tampilan kembali
// mengikuti data server.

"use client";

import { CheckIcon, LoaderCircleIcon } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Money } from "@/components/money";
import { NumberInput } from "@/components/number-input";
import { Button } from "@/components/ui/button";
import { ASSET_KIND_LABELS, OWNERSHIP_LABELS, OWNERSHIPS, type Ownership } from "@/features/assets/constants";
import { useOnLeave } from "@/hooks/use-on-leave";
import { notify } from "@/lib/notify";
import { shortMonth } from "@/lib/periods";
import { cn } from "@/lib/utils";
import { saveBalances } from "../actions";
import type { BalanceEntry, BalanceSheet } from "../queries";
import { Delta } from "./delta";

const initialOf = (entry: BalanceEntry) => entry.saved ?? entry.previous;

export function BalanceForm({
  period,
  sheet,
  defaultOwnership,
}: {
  period: string;
  sheet: BalanceSheet;
  defaultOwnership: Ownership;
}) {
  const owners = OWNERSHIPS.filter((owner) => sheet.entries.some((entry) => entry.ownership === owner));
  const [selected, setSelected] = useState(defaultOwnership);
  const owner = owners.includes(selected) ? selected : owners[0];
  const [edits, setEdits] = useState<Record<string, number | null>>({});
  useOnLeave(() => setEdits({}));
  const [pending, startTransition] = useTransition();

  const valueOf = (entry: BalanceEntry) => (entry.accountId in edits ? edits[entry.accountId] : initialOf(entry));
  const entriesOf = (target: Ownership) => sheet.entries.filter((entry) => entry.ownership === target);
  const isDone = (target: Ownership) =>
    entriesOf(target).every((entry) => entry.saved !== null && !(entry.accountId in edits));

  const entries = entriesOf(owner);
  const entrusted = owner === "JOINT" ? 0 : sheet.entrusted[owner];
  const total = entries.reduce((sum, entry) => sum + (valueOf(entry) ?? 0), 0) - entrusted;
  const ownerLabel = OWNERSHIP_LABELS[owner].toLowerCase();

  function save() {
    startTransition(async () => {
      const result = await saveBalances({
        period,
        entries: entries.map((entry) => ({
          accountId: entry.accountId,
          amount: valueOf(entry),
          shown: initialOf(entry),
        })),
      });
      if (!result.success) {
        notify.error(result.message);
        return;
      }
      notify.success(`Saldo ${ownerLabel} disimpan.`);
      const savedIds = new Set(entries.map((entry) => entry.accountId));
      setEdits((current) => Object.fromEntries(Object.entries(current).filter(([id]) => !savedIds.has(id))));
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {owners.length > 1 && (
        <div role="tablist" aria-label="Pemilik" className="flex gap-1.5 rounded-xl bg-muted p-1.5">
          {owners.map((target) => (
            <button
              key={target}
              type="button"
              role="tab"
              aria-selected={target === owner}
              onClick={() => setSelected(target)}
              className={cn(
                "flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring",
                target === owner ? "bg-card text-brand-soft-foreground shadow-sm" : "text-muted-foreground",
              )}
            >
              {OWNERSHIP_LABELS[target]}
              {isDone(target) && <CheckIcon className="size-4 text-gain" aria-label="sudah dicatat" />}
            </button>
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border bg-card">
        <ul className="divide-y">
          {entries.map((entry) => {
            const value = valueOf(entry);
            return (
              <li
                key={entry.accountId}
                className="grid grid-cols-[minmax(0,1fr)_9rem] items-center gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_13rem]"
              >
                <div className="min-w-0">
                  <label htmlFor={entry.accountId} className="block text-sm font-semibold break-words">
                    {entry.name}
                  </label>
                  <p className="text-xs text-muted-foreground">
                    {entry.previous === null || !sheet.previousPeriod ? (
                      ASSET_KIND_LABELS[entry.kind]
                    ) : (
                      <>
                        {shortMonth(sheet.previousPeriod)} <Money value={entry.previous} />
                      </>
                    )}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <NumberInput
                    id={entry.accountId}
                    value={value}
                    onChange={(next) => setEdits((current) => ({ ...current, [entry.accountId]: next }))}
                    thousandSeparator
                    min={0}
                    max={1_000_000_000_000_000}
                    placeholder="0"
                    className="text-right text-sm font-bold tabular-nums md:text-sm"
                  />
                  {value !== null && entry.previous !== null && (
                    <Delta value={value - entry.previous} className="text-xs" />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {entrusted !== 0 && (
          <Link
            href="/funds"
            className="flex items-center justify-between gap-3 border-t bg-trust-soft p-4 text-trust-soft-foreground"
          >
            <span>
              <span className="block text-sm font-semibold">Dana titipan</span>
              <span className="text-xs">Terisi otomatis dari catatan Titipan</span>
            </span>
            <Money value={-entrusted} className="text-base font-bold" />
          </Link>
        )}
      </div>

      <div className="sticky bottom-24 z-10 flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-lg md:bottom-4">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Bersih {ownerLabel}</p>
          <Money value={total} className="text-base font-extrabold" />
        </div>
        <Button onClick={save} disabled={pending}>
          {pending && <LoaderCircleIcon className="animate-spin" />}
          {pending ? "Menyimpan..." : `Simpan saldo ${ownerLabel}`}
        </Button>
      </div>
    </div>
  );
}
