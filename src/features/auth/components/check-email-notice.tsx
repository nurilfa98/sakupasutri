// Petunjuk "cek email Anda" setelah daftar atau meminta password baru.

import { MailCheckIcon } from "lucide-react";
import type { ReactNode } from "react";

export function CheckEmailNotice({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="flex flex-col gap-3 rounded-2xl bg-brand-soft p-5 text-brand-soft-foreground">
      <MailCheckIcon className="size-8" />
      <p className="text-lg font-bold">Cek email Anda</p>
      <p className="text-sm">{children}</p>
      <p className="text-sm">Belum masuk? Periksa folder Spam, atau tunggu beberapa menit.</p>
    </div>
  );
}
