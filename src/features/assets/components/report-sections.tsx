// Bagian-bagian halaman Perkembangan aset (/assets/report): dana cair, kartu per
// tahun. Angkanya dari features/assets/report.ts, sama
// dengan tab Ringkasan di file Excel.

import Link from "next/link";
import type { ReactNode } from "react";
import { Money } from "@/components/money";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Delta } from "@/features/balances/components/delta";
import { formatPercent } from "@/lib/format";
import { cn } from "@/lib/utils";
import { formatPeriod, shortMonth } from "@/lib/periods";
import { LIQUIDITY_DESCRIPTIONS, LIQUIDITY_LABELS, OWNERSHIP_LABELS, OWNERSHIPS, type Liquidity } from "../constants";
import type { LiquidityReport, YearReport } from "../report";

const LIQUIDITY_COLORS: Record<Liquidity, string> = {
  LIQUID: "bg-chart-1",
  SEMI: "bg-chart-2",
  ILLIQUID: "bg-chart-3",
};

function Notice({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-trust-soft px-4 py-3 text-sm text-trust-soft-foreground">{children}</p>;
}

// Milik sendiri per kelompok: yang cair, yang perlu dicairkan dulu, dan yang tidak cair.
export function LiquidityCard({ report, period }: { report: LiquidityReport; period: string }) {
  const positive = report.rows.filter((row) => row.own > 0);
  const sum = positive.reduce((total, row) => total + row.own, 0);
  const hasEntrusted = report.entrusted > 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Dana cair & tidak cair</CardTitle>
        <CardDescription>
          Milik sendiri, {formatPeriod(period)}
          {hasEntrusted && ", sudah dikurangi dana titipan"}. Pengelompokannya dari jenis asetnya.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {sum > 0 && (
          <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
            {positive.map((row) => (
              <span
                key={row.liquidity}
                className={LIQUIDITY_COLORS[row.liquidity]}
                style={{ flexGrow: row.own, flexBasis: 0, minWidth: 4 }}
              />
            ))}
          </div>
        )}
        <ul className="divide-y">
          {report.rows.map((row) => (
            <li key={row.liquidity} className="flex items-start gap-3 py-3 first:pt-0">
              <span
                className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", LIQUIDITY_COLORS[row.liquidity])}
                aria-hidden
              />
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                {/* Judul + persen tidak boleh turun baris; nominal di kanan, baris sendiri. */}
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-semibold whitespace-nowrap">
                    {LIQUIDITY_LABELS[row.liquidity]}
                    {sum > 0 && row.own > 0 && (
                      <span className="ml-2 font-normal text-muted-foreground">
                        {formatPercent(row.own / sum).replace("+", "")}
                      </span>
                    )}
                  </span>
                  <Money value={row.own} className={cn("shrink-0 text-sm font-bold", row.own < 0 && "text-loss")} />
                </span>
                <span className="text-xs text-muted-foreground">{LIQUIDITY_DESCRIPTIONS[row.liquidity]}</span>
                {row.entrusted > 0 && (
                  <span className="text-xs text-muted-foreground">
                    <Money value={row.total} /> − titipan <Money value={row.entrusted} />
                  </span>
                )}
              </span>
            </li>
          ))}
          <li className="flex items-center justify-between gap-3 py-3 last:pb-0">
            <span className="text-sm font-semibold">Total milik sendiri</span>
            <Money value={report.own} className="text-sm font-extrabold" />
          </li>
        </ul>

        {report.isShort && (
          <Notice>
            Dana titipan lebih besar dari aset cair Anda, jadi dana cair milik sendiri minus. Kalau sebagian titipan
            sebenarnya ada di aset lain, atur di bagian <strong>Disimpan di mana</strong> pada{" "}
            <Link href="/funds" className="font-semibold underline">
              dana titipan
            </Link>
            .
          </Notice>
        )}
        {report.isOverPlaced && (
          <Notice>
            Titipan yang tercatat disimpan di aset lebih besar dari uang titipan yang dipegang. Perbarui di bagian{" "}
            <strong>Disimpan di mana</strong> pada{" "}
            <Link href="/funds" className="font-semibold underline">
              dana titipan
            </Link>
            .
          </Notice>
        )}
        {hasEntrusted && !report.hasPlacements && (
          <p className="text-xs text-muted-foreground">
            Titipan belum diatur disimpan di aset mana, jadi seluruhnya dianggap ada di aset cair. Atur di bagian{" "}
            <strong>Disimpan di mana</strong> pada{" "}
            <Link href="/funds" className="font-semibold underline">
              dana titipan
            </Link>
            .
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function Growth({ value }: { value: number }) {
  return (
    <span
      className={cn(
        "text-sm font-semibold",
        value > 0 ? "text-gain" : value < 0 ? "text-loss" : "text-muted-foreground",
      )}
    >
      {formatPercent(value)}
    </span>
  );
}

type YearRow = { label: string; note?: ReactNode; value: ReactNode };

// Dana titipan: langsung berapa yang berkurang (atau bertambah), dengan keterangan kecil
// jumlah di bulan pembanding dan di bulan terakhir. Total aset sengaja tidak
// ditampilkan: ia sudah memuat dana titipan, jadi tidak menjelaskan perkembangan harta sendiri.
function entrustedRows(report: YearReport): YearRow[] {
  const { base, end, entrustedChange: change } = report;
  if (end.entrusted === 0 && base.entrusted === 0) return [];
  const value = (amount: number) => <Money value={amount} className="font-semibold text-trust-soft-foreground" />;
  // Tanpa pembanding (catatan baru satu bulan): hanya jumlah sekarang.
  if (change === null) return [{ label: "Dana titipan", value: value(end.entrusted) }];
  if (change === 0) {
    return [{ label: "Dana titipan", note: "Tidak berubah", value: value(end.entrusted) }];
  }
  return [
    {
      label: change < 0 ? "Berkurang" : "Bertambah",
      note: (
        <>
          Dana titipan <Money value={base.entrusted} /> → <Money value={end.entrusted} />
        </>
      ),
      value: value(Math.abs(change)),
    },
  ];
}

// Satu tahun: kekayaan bersih akhir tahun dan seberapa banyak berubah.
export function YearCard({ report }: { report: YearReport }) {
  const owners = OWNERSHIPS.filter((owner) => report.end.accounts.some((account) => account.ownership === owner));
  const rows: YearRow[] = [
    ...entrustedRows(report),
    ...(report.averagePerMonth !== null
      ? [{ label: "Rata-rata per bulan", value: <Delta value={report.averagePerMonth} /> }]
      : []),
  ];

  return (
    <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-lg font-extrabold">{report.year}</h3>
        <span className="text-xs text-muted-foreground">
          Sampai {shortMonth(report.end.period)} · dibanding {shortMonth(report.base.period)}{" "}
          {report.base.period.slice(0, 4)}
        </span>
      </div>
      <div>
        <p className="text-sm text-muted-foreground">Kekayaan bersih</p>
        <div className="flex flex-wrap items-baseline gap-x-3">
          <Money value={report.net} className="text-xl font-extrabold" />
          {report.netChange !== null && (
            <span className="flex items-baseline gap-2">
              <Delta value={report.netChange} />
              {report.growth !== null && <Growth value={report.growth} />}
            </span>
          )}
        </div>
      </div>
      <dl className="flex flex-col gap-2 border-t pt-3 text-sm">
        {rows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-3">
            <dt className="text-muted-foreground">
              {row.label}
              {row.note && <span className="block text-xs">{row.note}</span>}
            </dt>
            <dd>{row.value}</dd>
          </div>
        ))}
      </dl>
      {owners.length > 1 && (
        <dl className="flex flex-col gap-2 border-t pt-3 sm:flex-row sm:justify-between">
          {owners.map((owner) => (
            <div
              key={owner}
              className="flex items-baseline justify-between gap-2 sm:flex-col sm:items-start sm:justify-start sm:gap-0"
            >
              <dt className="text-xs text-muted-foreground">{OWNERSHIP_LABELS[owner]}</dt>
              <dd>
                <Money value={report.byOwnership[owner]} className="text-sm font-bold" />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
