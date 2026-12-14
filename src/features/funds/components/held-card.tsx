// Kartu kuning "Sisa uang yang dipegang" dengan rincian diterima, terpakai, dan
// masih dipinjam.

import { Money } from "@/components/money";
import type { FundSummary } from "../ledger";

export function HeldCard({ title, summary }: { title: string; summary: FundSummary }) {
  const parts = [
    { label: "Diterima", value: summary.received },
    { label: "Terpakai", value: summary.spent },
    { label: "Dipinjam", value: summary.outstanding },
  ];
  return (
    <section className="flex flex-col gap-4 rounded-3xl bg-trust p-5 text-trust-foreground sm:p-7">
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <Money
          value={summary.held}
          className="text-[clamp(1.75rem,8.5vw,2.75rem)] leading-tight font-extrabold tracking-tight"
        />
      </div>
      <dl className="grid gap-x-4 gap-y-2 border-t border-trust-foreground/20 pt-4 sm:grid-cols-3">
        {parts.map((part) => (
          <div key={part.label} className="flex justify-between gap-2 sm:flex-col sm:justify-start sm:gap-0">
            <dt className="text-sm">{part.label}</dt>
            <dd className="font-bold">
              <Money value={part.value} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
