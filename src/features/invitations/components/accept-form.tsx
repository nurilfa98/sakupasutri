// Tombol menerima undangan di /invite/[token] (sudah login).

"use client";

import { ActionForm } from "@/components/action-form";
import { acceptInvitation } from "../actions";

export function AcceptInvitationForm({ token }: { token: string }) {
  return (
    <ActionForm action={acceptInvitation} hidden={{ token }} submitLabel="Terima undangan" pendingLabel="Membuka...">
      {() => null}
    </ActionForm>
  );
}
