// Judul halaman publik (masuk, daftar, lupa password, undangan).

import type { ReactNode } from "react";

export function PublicHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
      {children && <p className="text-sm text-muted-foreground">{children}</p>}
    </div>
  );
}
