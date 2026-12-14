// Form mengganti password sementara saat pertama masuk (/change-password).

"use client";

import { ActionForm } from "@/components/action-form";
import { replaceTemporaryPassword } from "../actions";
import { NewPasswordFields } from "./password-fields";

export function FirstPasswordForm({ email, next }: { email: string; next: string }) {
  return (
    <ActionForm action={replaceTemporaryPassword} hidden={{ next }} submitLabel="Simpan password">
      {(error) => (
        <>
          <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />
          <NewPasswordFields error={error} />
        </>
      )}
    </ActionForm>
  );
}
