// Form membuat password baru dari tautan email (/reset-password?token=…).

"use client";

import { ActionForm } from "@/components/action-form";
import { resetPassword } from "../actions";
import { NewPasswordFields } from "./password-fields";

export function ResetPasswordForm({ token }: { token: string }) {
  return (
    <ActionForm action={resetPassword} hidden={{ token }} submitLabel="Simpan password baru">
      {(error) => <NewPasswordFields error={error} />}
    </ActionForm>
  );
}
