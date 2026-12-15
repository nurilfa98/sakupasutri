// Panel berisi form yang dibuka dari sebuah tombol: naik dari bawah di HP, dialog
// mengambang di tengah layar di desktop. Dipakai supaya form yang jarang dipakai tidak
// memanjangkan halaman. Isinya dibuat saat panel dibuka, sehingga form selalu
// mulai dari nilai terbaru.
//
//   <FormSheet title="Ubah data" triggerLabel="Ubah">
//     {(close) => <SomeForm onSuccess={close} />}
//   </FormSheet>
//
// `children` berupa fungsi, jadi FormSheet hanya bisa dipanggil dari Client Component
// (fungsi tidak bisa dikirim dari Server Component).

"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
import { useOnLeave } from "@/hooks/use-on-leave";
import { cn } from "@/lib/utils";

type FormSheetProps = {
  title: string;
  description?: string;
  triggerLabel: string;
  triggerIcon?: ReactNode;
  triggerVariant?: ComponentProps<typeof Button>["variant"];
  triggerSize?: ComponentProps<typeof Button>["size"];
  triggerClassName?: string;
  wide?: boolean; // dialog desktop lebih lebar, untuk form dua kolom
  children: (close: () => void) => ReactNode;
};

export function FormSheet({
  title,
  description,
  triggerLabel,
  triggerIcon,
  triggerVariant,
  triggerSize,
  triggerClassName,
  wide,
  children,
}: FormSheetProps) {
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();
  useOnLeave(() => setOpen(false));

  const body = (
    <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      {children(() => setOpen(false))}
    </div>
  );

  // Sheet dan Dialog sama-sama Dialog Base UI, jadi satu Root dan trigger cukup;
  // hanya pembungkus isinya yang berbeda menurut ukuran layar.
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant={triggerVariant} size={triggerSize} className={triggerClassName} />}>
        {triggerIcon}
        {triggerLabel}
      </DialogTrigger>
      {isMobile ? (
        <SheetContent side="bottom" className="max-h-[92svh] gap-0 rounded-t-3xl">
          <SheetHeader className="p-5 pr-14">
            <SheetTitle className="text-lg font-bold">{title}</SheetTitle>
            {description && <SheetDescription>{description}</SheetDescription>}
          </SheetHeader>
          {body}
        </SheetContent>
      ) : (
        <DialogContent className={cn("flex max-h-[90svh] flex-col gap-0 p-0", wide ? "sm:max-w-2xl" : "sm:max-w-lg")}>
          <div className="flex flex-col gap-0.5 p-5 pr-14">
            <DialogTitle className="text-lg">{title}</DialogTitle>
            {description && <DialogDescription>{description}</DialogDescription>}
          </div>
          {body}
        </DialogContent>
      )}
    </Dialog>
  );
}
