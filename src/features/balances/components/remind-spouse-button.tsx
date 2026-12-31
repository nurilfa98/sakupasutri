// Tombol "Kirim pengingat" di Beranda: mengabari pasangan lewat notifikasi aplikasi
// agar ia mencatat saldo asetnya.

"use client";

import { BellRingIcon, LoaderCircleIcon } from "lucide-react";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { notify } from "@/lib/notify";
import { remindSpouse } from "../actions";

export function RemindSpouseButton({ spouseLabel }: { spouseLabel: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await remindSpouse();
          if (result.success) notify.success(`Pengingat terkirim ke ${spouseLabel.toLowerCase()}.`);
          else notify.error(result.message);
        })
      }
    >
      {pending ? <LoaderCircleIcon className="animate-spin" /> : <BellRingIcon />}
      Kirim pengingat
    </Button>
  );
}
