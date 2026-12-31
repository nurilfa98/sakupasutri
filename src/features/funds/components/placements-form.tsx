// Form "Disimpan di mana": aset tempat uang dana titipan ini disimpan, beserta jumlahnya.
// User menambah baris hanya untuk aset yang dipakai (biasanya beberapa saja), bukan
// seluruh aset. Hanya untuk suami & istri; memuat nama aset, jadi tidak dipakai di
// halaman keluarga besar.

"use client";

import { PlusIcon, XIcon } from "lucide-react";
import { useRef, useState } from "react";
import { ActionForm } from "@/components/action-form";
import { Money } from "@/components/money";
import { NumberInput } from "@/components/number-input";
import { OptionSelect } from "@/components/option-select";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/text-field";
import {
  ASSET_KIND_LABELS,
  ASSET_KIND_LIQUIDITY,
  LIQUIDITY_LABELS,
  OWNERSHIP_LABELS,
} from "@/features/assets/constants";
import type { FieldErrorOf } from "@/hooks/use-field-errors";
import { savePlacements } from "../actions";
import { PLACEMENT_PREFIX } from "../constants";
import type { PlacementTarget } from "../queries";

export function PlacementsForm({
  fundId,
  held,
  targets,
}: {
  fundId: string;
  held: number;
  targets: PlacementTarget[];
}) {
  return (
    <ActionForm
      action={savePlacements}
      hidden={{ fundId }}
      submitLabel="Simpan"
      successMessage="Tersimpan."
      successHref={`/funds/${fundId}`}
    >
      {(error) => <PlacementFields held={held} targets={targets} error={error} />}
    </ActionForm>
  );
}

type Row = { key: number; assetId: string; amount: number | null };

// Dipisah dari PlacementsForm supaya baris yang ditambah ikut dikosongkan saat
// halaman ditinggalkan (ActionForm dipasang ulang).
function PlacementFields({ held, targets, error }: { held: number; targets: PlacementTarget[]; error: FieldErrorOf }) {
  // Awalnya hanya aset yang sudah menyimpan titipan; bila belum ada, satu baris kosong.
  const [rows, setRows] = useState<Row[]>(() => {
    const saved = targets.filter((target) => target.amount > 0);
    return saved.length > 0
      ? saved.map((target, key) => ({ key, assetId: target.id, amount: target.amount }))
      : [{ key: 0, assetId: "", amount: null }];
  });
  const nextKey = useRef(rows.length);

  const taken = new Set(rows.map((row) => row.assetId));
  const canAdd = targets.some((target) => !taken.has(target.id)) && rows.every((row) => row.assetId);
  const placed = rows.reduce((sum, row) => sum + (row.assetId ? (row.amount ?? 0) : 0), 0);
  const rest = held - placed;

  const update = (key: number, change: Partial<Row>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...change } : row)));

  return (
    <>
      {rows.map((row) => {
        const target = targets.find(({ id }) => id === row.assetId);
        const name = `${PLACEMENT_PREFIX}${row.assetId}`;
        const amountId = `placement-amount-${row.key}`;
        return (
          <div key={row.key} className="flex flex-col gap-3 rounded-xl border p-3">
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <OptionSelect
                  options={targets
                    .filter((item) => item.id === row.assetId || !taken.has(item.id))
                    .map((item) => ({ value: item.id, label: item.name }))}
                  value={row.assetId}
                  onValueChange={(assetId) => update(row.key, { assetId })}
                  placeholder="Pilih aset"
                />
              </div>
              {rows.length > 1 || row.assetId ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Hapus baris"
                  onClick={() => setRows((current) => current.filter(({ key }) => key !== row.key))}
                >
                  <XIcon />
                </Button>
              ) : null}
            </div>
            {target && (
              <p className="-mt-1 text-xs text-muted-foreground">
                {ASSET_KIND_LABELS[target.kind]} · {LIQUIDITY_LABELS[ASSET_KIND_LIQUIDITY[target.kind]]} ·{" "}
                {OWNERSHIP_LABELS[target.ownership]}
              </p>
            )}
            <FormField id={amountId} label="Jumlah" error={target ? error(name) : undefined}>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-bold text-muted-foreground">
                  Rp
                </span>
                <NumberInput
                  id={amountId}
                  name={row.assetId ? name : undefined}
                  value={row.amount}
                  onChange={(amount) => update(row.key, { amount })}
                  disabled={!row.assetId}
                  thousandSeparator
                  min={0}
                  placeholder="0"
                  aria-invalid={!!(target && error(name))}
                  className="h-10 pl-10 text-base font-bold md:text-base"
                />
              </div>
            </FormField>
          </div>
        );
      })}

      <Button
        type="button"
        variant="outline"
        disabled={!canAdd}
        onClick={() => setRows((current) => [...current, { key: nextKey.current++, assetId: "", amount: null }])}
      >
        <PlusIcon />
        Tambah aset
      </Button>

      <dl className="flex flex-col gap-2 rounded-xl bg-muted px-4 py-3 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">Disimpan di aset</dt>
          <dd>
            <Money value={placed} className="font-semibold" />
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-muted-foreground">Sisanya (di aset cair)</dt>
          <dd>
            <Money value={Math.max(rest, 0)} className="font-semibold" />
          </dd>
        </div>
      </dl>
      <p className="text-xs text-muted-foreground">Hanya terlihat oleh Anda berdua.</p>
      {(rest < 0 || error("total")) && (
        <p role="alert" className="text-sm text-destructive">
          {error("total") ?? "Jumlahnya melebihi uang yang dipegang, yaitu "}
          {!error("total") && <Money value={held} className="font-semibold" />}
        </p>
      )}
    </>
  );
}
