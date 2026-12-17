// Pilihan tunggal berbentuk tombol besar berjajar (radio asli di baliknya, jadi
// bisa dipakai keyboard dan pembaca layar). Cocok untuk 2 sampai 4 pilihan; lebih
// dari itu pakai OptionSelect.

"use client";

import { cn } from "@/lib/utils";

export function ChoiceCards({
  name,
  label,
  options,
  defaultValue,
  value,
  onValueChange,
  className,
}: {
  name: string;
  label: string; // dibacakan pembaca layar
  options: { value: string; label: string }[];
  defaultValue?: string;
  value?: string; // terkendali
  onValueChange?: (value: string) => void;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "flex gap-1.5 rounded-xl border border-transparent bg-muted p-1.5 group-data-[invalid=true]/field:border-destructive",
        className,
      )}
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="flex min-h-10 flex-1 cursor-pointer items-center justify-center rounded-lg border border-transparent px-3 text-center text-sm font-semibold text-muted-foreground transition-colors has-checked:border-input has-checked:bg-card has-checked:text-brand-soft-foreground has-focus-visible:border-ring"
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            className="sr-only"
            required
            {...(value === undefined
              ? { defaultChecked: option.value === defaultValue }
              : { checked: option.value === value })}
            onChange={() => onValueChange?.(option.value)}
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
