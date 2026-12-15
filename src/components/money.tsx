// Nominal rupiah. Semua uang di halaman Ruang Keluarga ditampilkan lewat <Money>
// supaya ikut tersembunyi saat tombol mata ditekan (misal saat membuka aplikasi
// di tempat umum). Pilihan tersimpan di browser perangkat itu saja.
//
// <Money value={1500000} />            → Rp1.500.000
// <Money value={-1500000} signed />    → −Rp1.500.000   (dengan tanda + / −)
// <Money value={1500000} compact />    → Rp1,5 jt

"use client";

import { EyeIcon, EyeOffIcon } from "lucide-react";
import { useSyncExternalStore } from "react";
import { NAV_ICON_BUTTON_CLASS } from "@/components/layout/nav-config";
import { Button } from "@/components/ui/button";
import { formatRupiah, formatRupiahCompact } from "@/lib/format";
import { HIDE_MONEY_KEY } from "@/lib/hide-money";
import { cn } from "@/lib/utils";

const CHANGE_EVENT = "hide-money-change";

export function Money({
  value,
  signed,
  compact,
  className,
}: {
  value: number;
  signed?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const amount = compact ? formatRupiahCompact(Math.abs(value)) : formatRupiah(Math.abs(value));
  const sign = value < 0 ? "−" : signed && value > 0 ? "+" : "";
  return (
    <span className={cn("whitespace-nowrap tabular-nums", className)}>
      <span className="money-shown">
        {sign}
        {amount}
      </span>
      <span className="money-masked">
        <span aria-hidden>Rp••••••</span>
        <span className="sr-only">Nominal disembunyikan</span>
      </span>
    </span>
  );
}

const isHidden = () => document.documentElement.hasAttribute("data-hide-money");

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

export function HideMoneyToggle() {
  const hidden = useSyncExternalStore(subscribe, isHidden, () => false);

  function toggle() {
    const next = !isHidden();
    document.documentElement.toggleAttribute("data-hide-money", next);
    try {
      localStorage.setItem(HIDE_MONEY_KEY, next ? "1" : "0");
    } catch {
      // Penyimpanan diblokir (mode privat): pilihan berlaku sampai halaman dimuat ulang.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }

  const label = hidden ? "Tampilkan nominal" : "Sembunyikan nominal";
  return (
    <Button
      variant="ghost"
      size="icon"
      className={NAV_ICON_BUTTON_CLASS}
      aria-label={label}
      title={label}
      aria-pressed={hidden}
      onClick={toggle}
    >
      {hidden ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
    </Button>
  );
}
