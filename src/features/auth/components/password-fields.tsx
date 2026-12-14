// Isian "Password baru" + "Ulangi password baru", dipakai form buat password baru
// dan ganti password.

import { PasswordInput } from "@/components/password-input";
import { FormField } from "@/components/text-field";
import type { FieldErrorOf } from "@/hooks/use-field-errors";

export function NewPasswordFields({ error }: { error: FieldErrorOf }) {
  return (
    <>
      <FormField id="newPassword" label="Password baru" description="Minimal 8 karakter." error={error("newPassword")}>
        <PasswordInput
          id="newPassword"
          name="newPassword"
          autoComplete="new-password"
          required
          aria-invalid={!!error("newPassword")}
        />
      </FormField>
      <FormField id="confirmPassword" label="Ulangi password baru" error={error("confirmPassword")}>
        <PasswordInput
          id="confirmPassword"
          name="confirmPassword"
          autoComplete="new-password"
          required
          aria-invalid={!!error("confirmPassword")}
        />
      </FormField>
    </>
  );
}
