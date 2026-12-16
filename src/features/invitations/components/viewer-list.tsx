// Daftar keluarga yang memantau satu dana titipan, dengan tombol cabut akses.

"use client";

import { ActionDialog } from "@/components/action-dialog";
import { removeViewer } from "../actions";

export type ViewerRow = { id: string; fullName: string; email: string; lastSeenLabel: string | null };

export function ViewerList({ fundId, viewers }: { fundId: string; viewers: ViewerRow[] }) {
  if (viewers.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        Belum ada keluarga yang memantau dana ini.
      </p>
    );
  }
  return (
    <ul className="divide-y rounded-2xl border bg-card">
      {viewers.map((viewer) => (
        <li key={viewer.id} className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{viewer.fullName}</p>
            <p className="truncate text-xs text-muted-foreground">{viewer.email}</p>
            <p className="text-xs text-muted-foreground">
              {viewer.lastSeenLabel ? `Terakhir melihat ${viewer.lastSeenLabel}` : "Belum pernah melihat"}
            </p>
          </div>
          <ActionDialog
            label="Cabut akses"
            variant="destructive"
            size="sm"
            title={`Cabut akses ${viewer.fullName}?`}
            description="Orang ini tidak bisa melihat dana titipan ini lagi. Anda bisa mengundangnya kembali kapan saja."
            confirmLabel="Cabut akses"
            successMessage="Akses dicabut."
            onConfirm={() => removeViewer(fundId, viewer.id)}
          />
        </li>
      ))}
    </ul>
  );
}
