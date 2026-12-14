// Pengingat masa aktif di atas semua halaman, hanya untuk suami & istri. Tampil
// saat hampir habis atau sudah habis. Keluarga besar tidak pernah melihatnya.

import Link from "next/link";
import { cn } from "@/lib/utils";
import { REMINDER_DAYS, type Plan } from "../period";

export function SubscriptionBanner({ plan }: { plan: Plan }) {
  if (plan.daysLeft > REMINDER_DAYS) return null;
  const name = plan.kind === "TRIAL" ? "Masa coba" : "Langganan";
  return (
    <Link
      href="/account/subscription"
      className={cn(
        "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl border px-4 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
        plan.isReadOnly ? "border-destructive/30 bg-destructive/10" : "bg-card",
      )}
    >
      <span>
        {plan.isReadOnly
          ? `${name} sudah habis. Data Anda aman, tetapi hanya bisa dilihat dan diunduh.`
          : plan.daysLeft === 0
            ? `${name} berakhir hari ini.`
            : `${name} tersisa ${plan.daysLeft} hari.`}
      </span>
      <span className="font-semibold text-brand-soft-foreground">Perpanjang</span>
    </Link>
  );
}
