// Pemilih bulan di halaman Catat saldo. Bulannya disimpan di URL (?month=2026-12).

"use client";

import { useRouter } from "next/navigation";
import { MonthPicker } from "@/components/date-picker";

export function MonthSelect({ value, max }: { value: string; max: string }) {
  const router = useRouter();
  return (
    <div className="w-44">
      <MonthPicker
        // Teks isian 14px di semua lebar layar (bawaan 16px di HP).
        className="[&_button]:text-sm"
        value={value}
        max={max}
        required
        onValueChange={(month) => month && router.push(`/balances?month=${month}`)}
      />
    </div>
  );
}
