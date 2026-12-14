// Selisih dari bulan sebelumnya: hijau bila naik, merah bila turun. Tanda +/−
// selalu tampil, jadi artinya tidak bergantung pada warna saja.

import { Money } from "@/components/money";
import { cn } from "@/lib/utils";

export function Delta({ value, className }: { value: number; className?: string }) {
  if (value === 0) return <span className={cn("text-sm text-muted-foreground", className)}>Tetap</span>;
  return (
    <Money
      value={value}
      signed
      className={cn("text-sm font-semibold", value > 0 ? "text-gain" : "text-loss", className)}
    />
  );
}
