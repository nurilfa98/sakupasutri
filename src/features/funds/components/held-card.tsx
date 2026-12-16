// Kartu kuning "Sisa uang yang dipegang" dengan rincian diterima, terpakai, dan
// masih dipinjam.

import { Money } from "@/components/money";
import { cn } from "@/lib/utils";
import type { FundSummary } from "../ledger";

export function HeldCard({
  title,
  summary,
  receivedLabel = "Diterima",
  compact,
}: {
  title: string;
  summary: FundSummary;
  receivedLabel?: string; // keluarga besar membaca "Dari", bukan "Diterima"
  compact?: boolean; // jarak nominal, garis, dan rincian dirapatkan (tampilan keluarga besar)
}) {
  const parts = [
    { label: receivedLabel, value: summary.received },
    { label: "Terpakai", value: summary.spent },
    { label: "Dipinjam", value: summary.outstanding },
  ];
  return (
    <section
      className={cn("flex flex-col rounded-3xl bg-trust p-5 text-trust-foreground sm:p-7", compact ? "gap-2" : "gap-4")}
    >
      <div>
        <h2 className="text-sm font-semibold">{title}</h2>
        <Money
          value={summary.held}
          className="text-[clamp(1.5rem,7vw,2.25rem)] leading-tight font-extrabold tracking-tight"
        />
      </div>
      <dl
        className={cn(
          "grid gap-x-4 border-t border-trust-foreground/20 sm:grid-cols-3",
          "gap-y-1",
          compact ? "pt-2" : "pt-4",
        )}
      >
        {parts.map((part) => (
          <div key={part.label} className="flex justify-between gap-2 sm:flex-col sm:justify-start sm:gap-0">
            <dt className="text-sm">{part.label}</dt>
            <dd className="text-sm font-bold">
              <Money value={part.value} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
