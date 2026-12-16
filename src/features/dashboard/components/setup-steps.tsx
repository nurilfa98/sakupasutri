// Langkah awal di Beranda sampai saldo bulan pertama dicatat.

import { CheckIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function SetupSteps({
  hasAssets,
  hasSpouse,
  hasFund,
}: {
  hasAssets: boolean;
  hasSpouse: boolean;
  hasFund: boolean;
}) {
  const steps = [
    {
      done: hasAssets,
      title: "Tambahkan aset",
      description: "Rekening, reksa dana, emas, dan lainnya.",
      href: "/assets/new",
      label: "Tambah",
    },
    {
      done: false,
      title: "Catat saldo bulan ini",
      description: "Cukup sebulan sekali. Kekayaan bersih langsung terlihat.",
      href: "/balances",
      label: "Catat",
    },
    {
      done: hasSpouse,
      title: "Undang pasangan",
      description: "Berdua melihat data yang sama.",
      href: "/account/household",
      label: "Undang",
    },
    {
      done: hasFund,
      title: "Punya uang titipan keluarga?",
      description: "Catat terpisah supaya tidak tercampur dengan uang Anda. Lewati bila tidak ada.",
      href: "/funds/new",
      label: "Buat",
    },
  ];
  return (
    <ol className="mx-auto w-full max-w-2xl divide-y rounded-2xl border bg-card">
      {steps.map((step, index) => (
        <li key={step.href} className="flex items-center gap-4 p-4">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full font-bold",
              step.done ? "bg-brand text-brand-foreground" : "bg-brand-soft text-brand-soft-foreground",
            )}
          >
            {step.done ? <CheckIcon className="size-5" aria-label="Selesai" /> : index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">{step.title}</p>
            <p className="text-xs text-muted-foreground">{step.description}</p>
          </div>
          {!step.done && (
            <Button variant="outline" nativeButton={false} render={<Link href={step.href} />}>
              {step.label}
            </Button>
          )}
        </li>
      ))}
    </ol>
  );
}
