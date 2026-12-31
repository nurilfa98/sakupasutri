// Kartu utama Beranda: kekayaan bersih berdua, dan batang pembanding uang milik
// berdua (putih) dengan uang titipan (kuning, bukan milik sendiri).

import { Money } from "@/components/money";
import type { PeriodSummary } from "@/features/balances/queries";
import { formatPeriod } from "@/lib/periods";
import { cn } from "@/lib/utils";

export function NetWorthCard({ latest, previous }: { latest: PeriodSummary; previous?: PeriodSummary }) {
  const change = previous ? latest.net - previous.net : null;
  const ownShare = latest.assets > 0 ? Math.min(100, Math.max(0, (latest.net / latest.assets) * 100)) : 0;
  return (
    <section className="flex flex-col gap-5 rounded-3xl bg-hero p-5 text-hero-foreground sm:p-7">
      <div className="flex flex-col gap-1">
        <h2 className="text-sm text-hero-muted">Kekayaan bersih berdua</h2>
        <Money value={latest.net} className="text-2xl leading-tight font-extrabold tracking-tight md:text-3xl" />
        {change !== null && previous && (
          <p className="text-sm">
            {change === 0 ? (
              `Sama dengan ${formatPeriod(previous.period)}`
            ) : (
              <>
                <Money
                  value={change}
                  signed
                  className={cn("font-bold", change > 0 ? "text-hero-gain" : "text-hero-loss")}
                />{" "}
                dari {formatPeriod(previous.period)}
              </>
            )}
          </p>
        )}
      </div>
      {latest.entrusted !== 0 && (
        <div className="flex flex-col gap-3">
          <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
            <div className="bg-hero-foreground" style={{ width: `${ownShare}%` }} />
            <div className="flex-1 bg-trust" />
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <Part label="Milik berdua" value={latest.net} swatch="bg-hero-foreground" />
            <Part label="Dana titipan" value={latest.entrusted} swatch="bg-trust" trust />
          </dl>
        </div>
      )}
    </section>
  );
}

function Part({ label, value, swatch, trust }: { label: string; value: number; swatch: string; trust?: boolean }) {
  return (
    <div>
      <dt className="flex items-start gap-1.5 text-hero-muted">
        <span className={cn("mt-1 size-2.5 shrink-0 rounded-full", swatch)} aria-hidden />
        {label}
      </dt>
      <dd className={cn("text-base font-bold", trust && "text-hero-trust")}>
        <Money value={value} />
      </dd>
    </div>
  );
}
