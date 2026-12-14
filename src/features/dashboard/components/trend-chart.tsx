// Grafik garis kekayaan bersih per bulan (satu garis, satu sumbu). Garis digambar
// SVG yang meregang selebar wadah; label dan titik berupa HTML supaya tidak ikut
// gepeng. Nilai lengkapnya juga tersedia sebagai tabel di halaman Aset.

"use client";

import { useState, type PointerEvent } from "react";
import { Money } from "@/components/money";
import { formatRupiah } from "@/lib/format";
import { formatPeriod, shortMonth } from "@/lib/periods";
import { cn } from "@/lib/utils";

export function TrendChart({ points }: { points: { period: string; net: number }[] }) {
  const [active, setActive] = useState<number | null>(null);
  const last = points.length - 1;
  const values = points.map((point) => point.net);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || Math.abs(max) || 1;

  // Posisi dalam persen; disisakan ruang di atas dan bawah untuk titik dan label.
  const x = (index: number) => (last === 0 ? 50 : (index / last) * 100);
  const y = (value: number) => (max === min ? 50 : 88 - ((value - min) / span) * 70);
  const line = points.map((point, index) => `${x(index)},${y(point.net)}`).join(" ");
  const shown = active ?? last;

  function handlePointer(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left) / box.width;
    setActive(Math.min(last, Math.max(0, Math.round(ratio * last))));
  }

  const summary = `Kekayaan bersih dari ${formatPeriod(points[0].period)} sampai ${formatPeriod(points[last].period)}.`;
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm text-muted-foreground">{formatPeriod(points[shown].period)}</span>
        <Money value={points[shown].net} className="font-bold" />
      </figcaption>
      <div
        role="img"
        aria-label={summary}
        className="relative mx-2 h-36 touch-pan-y"
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onPointerLeave={() => setActive(null)}
      >
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
          {[18, 53, 88].map((level) => (
            <line
              key={level}
              x1="0"
              x2="100"
              y1={level}
              y2={level}
              className="stroke-border"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <polyline
            points={line}
            fill="none"
            className="stroke-brand"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {active !== null && (
          <span className="absolute inset-y-0 w-px bg-foreground/30" style={{ left: `${x(active)}%` }} aria-hidden />
        )}
        <span
          aria-hidden
          className="absolute size-3 -translate-1/2 rounded-full bg-brand ring-3 ring-card"
          style={{ left: `${x(shown)}%`, top: `${y(points[shown].net)}%` }}
        />
      </div>
      <div className="relative mx-2 h-5 text-xs text-muted-foreground" aria-hidden>
        {points.map((point, index) => (
          <span
            key={point.period}
            className={cn(
              "absolute -translate-x-1/2",
              index === shown && "font-bold text-foreground",
              // Lebih dari 7 bulan di HP: tampilkan selang-seling agar tidak berimpit.
              points.length > 7 && (last - index) % 2 === 1 && "max-sm:hidden",
            )}
            style={{ left: `${x(index)}%` }}
          >
            {shortMonth(point.period)}
          </span>
        ))}
      </div>
      <ul className="sr-only">
        {points.map((point) => (
          <li key={point.period}>
            {formatPeriod(point.period)}: {formatRupiah(point.net)}
          </li>
        ))}
      </ul>
    </figure>
  );
}
