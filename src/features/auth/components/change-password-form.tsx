// Form ganti password di menu Akun → Keamanan. Input email tersembunyi
// (autoComplete="username") membantu password manager menyimpan password baru
// untuk akun yang benar.

"use client";

import { useState } from "react";
import { ActionForm } from "@/components/action-form";
import { PasswordInput } from "@/components/password-input";
import { FormField } from "@/components/text-field";
import { changePassword } from "../actions";
import { NewPasswordFields } from "./password-fields";

export function ChangePasswordForm({ email }: { email: string }) {
  // Key baru mengosongkan form setelah password tersimpan.
  const [version, setVersion] = useState(0);
  return (
    <ActionForm
      key={version}
      action={changePassword}
      submitLabel="Ganti password"
      successMessage="Password diganti. Perangkat lain sudah dikeluarkan."
      onSuccess={() => setVersion((current) => current + 1)}
    >
      {(error) => (
        <>
          <input type="email" name="username" value={email} autoComplete="username" readOnly hidden />
          <FormField id="currentPassword" label="Password saat ini" error={error("currentPassword")}>
            <PasswordInput
              id="currentPassword"
              name="currentPassword"
              autoComplete="current-password"
              required
              aria-invalid={!!error("currentPassword")}
            />
          </FormField>
          <NewPasswordFields error={error} />
        </>
      )}
    </ActionForm>
  );
}
