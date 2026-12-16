// Daftar undangan yang belum diterima, dengan tombol batalkan.

"use client";

import { ActionDialog } from "@/components/action-dialog";
import { cancelInvitation } from "../actions";

export function PendingInvitations({
  invitations,
}: {
  invitations: { id: string; inviteeName: string; expiresLabel: string }[];
}) {
  if (invitations.length === 0) return null;
  return (
    <ul className="divide-y rounded-2xl border bg-card">
      {invitations.map((invitation) => (
        <li key={invitation.id} className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{invitation.inviteeName}</p>
            <p className="text-xs text-muted-foreground">Belum diterima, berlaku sampai {invitation.expiresLabel}</p>
          </div>
          <ActionDialog
            label="Batalkan"
            variant="outline"
            size="sm"
            title={`Batalkan undangan ${invitation.inviteeName}?`}
            description="Tautan yang sudah dikirim tidak bisa dipakai lagi."
            confirmLabel="Batalkan undangan"
            successMessage="Undangan dibatalkan."
            onConfirm={() => cancelInvitation(invitation.id)}
          />
        </li>
      ))}
    </ul>
  );
}
