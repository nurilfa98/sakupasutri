// Ringkasan di atas halaman /assets: total aset (termasuk uang titipan yang
// tercampur di rekening), selisih dari bulan lalu, dana titipannya, total aset
// bersih pasutri, dan komposisinya per jenis dalam satu batang bertingkat dengan legenda. Warna batang
// hanya pembeda; setiap jenis juga ditulis lengkap dengan nominal dan persennya.

import { Money } from "@/components/money";
import { ASSET_KIND_LABELS, type AssetKind } from "@/features/assets/constants";
import { Delta } from "@/features/balances/components/delta";

// Lima jenis terbesar punya warna sendiri; sisanya abu-abu.
const SEGMENT_COLORS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"];
const REST_COLOR = "bg-muted-foreground/40";

const sharePercent = (share: number) => (share < 0.01 ? "<1%" : `${Math.round(share * 100)}%`);

export function AssetSummary({
  total,
  change,
  entrusted = 0,
  net,
  items,
}: {
  total: number;
  change?: number; // selisih total dari bulan sebelumnya
  entrusted?: number; // uang titipan yang dipegang suami/istri bulan ini
  net?: number; // total aset bersih pasutri (total − titipan)
  items: { kind: AssetKind; amount: number }[];
}) {
  const sorted = items.filter((item) => item.amount > 0).sort((a, b) => b.amount - a.amount);
  const sum = sorted.reduce((acc, item) => acc + item.amount, 0);
  const colorOf = (index: number) => SEGMENT_COLORS[index] ?? REST_COLOR;

  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div className="flex flex-col">
          <h2 className="text-sm font-semibold text-muted-foreground">Total aset</h2>
          <Money value={total} className="text-2xl font-extrabold tracking-tight md:text-3xl" />
          {entrusted > 0 && <p className="text-xs text-muted-foreground">Termasuk dana titipan</p>}
        </div>
        {change !== undefined && (
          <p className="text-sm text-muted-foreground">
            <Delta value={change} /> dari bulan lalu
          </p>
        )}
      </div>

      {entrusted > 0 && net !== undefined && (
        <dl className="grid gap-x-8 gap-y-2 border-t pt-3 text-sm sm:grid-cols-2">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Dana titipan</dt>
            <dd>
              <Money value={-entrusted} className="font-semibold text-trust-soft-foreground" />
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="font-semibold">
              Total aset bersih
              <span className="block text-xs font-normal text-muted-foreground">Suami, istri, dan bersama</span>
            </dt>
            <dd>
              <Money value={net} className="text-base font-extrabold" />
            </dd>
          </div>
        </dl>
      )}

      {sorted.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold">Aset disimpan di mana</h3>
          <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
            {sorted.map((item, index) => (
              <span
                key={item.kind}
                className={colorOf(index)}
                style={{ flexGrow: item.amount, flexBasis: 0, minWidth: 4 }}
              />
            ))}
          </div>
          <ul className="grid gap-x-8 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((item, index) => (
              <li key={item.kind} className="flex items-center gap-2 text-sm">
                <span className={`size-2.5 shrink-0 rounded-full ${colorOf(index)}`} aria-hidden />
                <span className="min-w-0 flex-1 truncate">{ASSET_KIND_LABELS[item.kind]}</span>
                <span className="shrink-0 text-muted-foreground">{sharePercent(item.amount / sum)}</span>
                <Money value={item.amount} className="w-28 shrink-0 text-right font-semibold" />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
