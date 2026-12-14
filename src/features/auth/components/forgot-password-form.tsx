// Form lupa password: meminta tautan untuk membuat password baru.

"use client";

import { useState } from "react";
import { ActionForm } from "@/components/action-form";
import { TextField } from "@/components/text-field";
import { useOnLeave } from "@/hooks/use-on-leave";
import { requestPasswordReset } from "../actions";
import { CheckEmailNotice } from "./check-email-notice";

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  useOnLeave(() => setSentTo(null));
  if (sentTo) {
    return (
      <CheckEmailNotice>
        Kami mengirim tautan untuk membuat password baru ke <strong className="break-all">{sentTo}</strong>. Berlaku 1
        jam.
      </CheckEmailNotice>
    );
  }
  return (
    <ActionForm
      action={requestPasswordReset}
      submitLabel="Kirim tautan"
      pendingLabel="Mengirim..."
      onSuccess={(data) => setSentTo(data.email)}
    >
      {(error) => (
        <TextField name="email" label="Email" type="email" autoComplete="email" required error={error("email")} />
      )}
    </ActionForm>
  );
}
