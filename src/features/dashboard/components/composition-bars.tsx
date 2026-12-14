// Batang mendatar "Aset disimpan di mana": satu warna, diurutkan dari yang
// terbesar, nilainya ditulis langsung di samping batang.

import { Money } from "@/components/money";
import { ASSET_KIND_LABELS, type AssetKind } from "@/features/assets/constants";

const sharePercent = (share: number) => (share < 0.01 ? "<1%" : `${Math.round(share * 100)}%`);

export function CompositionBars({ items }: { items: { kind: AssetKind; amount: number }[] }) {
  const sorted = items.filter((item) => item.amount > 0).sort((a, b) => b.amount - a.amount);
  const largest = sorted[0]?.amount ?? 0;
  const total = sorted.reduce((sum, item) => sum + item.amount, 0);
  return (
    <ul className="flex flex-col gap-4">
      {sorted.map((item) => (
        <li key={item.kind} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate">{ASSET_KIND_LABELS[item.kind]}</span>
            <span className="shrink-0">
              <Money value={item.amount} className="font-semibold" />{" "}
              <span className="text-sm text-muted-foreground">{sharePercent(item.amount / total)}</span>
            </span>
          </div>
          <div className="h-2.5 rounded-r-sm bg-muted" aria-hidden>
            <div
              className="h-full min-w-1 rounded-r-sm bg-brand"
              style={{ width: `${(item.amount / largest) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
