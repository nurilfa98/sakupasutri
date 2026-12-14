// Baris "Tampilan" di halaman Akun: seluruh barisnya bisa diklik dan membuka
// dialog pilihan tema. Memilih langsung berlaku dan menutup dialog.

"use client";

import { CheckIcon, PaletteIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useState } from "react";
import { MenuButton } from "@/components/menu-list";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { THEMES } from "./themes";

export function ThemeMenuItem() {
  const { theme = "system", setTheme } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <MenuButton icon={PaletteIcon} title="Tampilan" description="Terang, gelap, atau ikut sistem perangkat" />
        }
      />
      <DialogContent>
        <DialogTitle>Pilih tampilan</DialogTitle>
        <div className="flex flex-col gap-2">
          {THEMES.map(({ value, label, icon: Icon }) => {
            const selected = theme === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  setTheme(value);
                  setOpen(false);
                }}
                className={cn(
                  "flex min-h-13 items-center gap-3 rounded-xl border px-4 text-left font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected ? "border-brand bg-brand-soft text-brand-soft-foreground" : "hover:bg-muted",
                )}
              >
                <Icon className="size-5 shrink-0" />
                <span className="flex-1">{label}</span>
                {selected && <CheckIcon className="size-5 shrink-0" />}
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
