// Form profil sendiri (Akun → Profil). Email tampil baca saja karena menjadi
// jangkar kepemilikan akun.

"use client";

import { ActionForm } from "@/components/action-form";
import { TextField } from "@/components/text-field";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { updateOwnProfile } from "../actions";

export function ProfileForm({ user }: { user: { fullName: string; email: string } }) {
  return (
    <ActionForm action={updateOwnProfile} submitLabel="Simpan profil" successMessage="Profil disimpan.">
      {(error) => (
        <>
          <TextField
            name="fullName"
            label="Nama lengkap"
            defaultValue={user.fullName}
            autoComplete="name"
            required
            error={error("fullName")}
          />
          <Field>
            <FieldLabel>Email</FieldLabel>
            <p className="break-all">{user.email}</p>
            <FieldDescription>Dipakai untuk masuk dan tidak bisa diubah.</FieldDescription>
          </Field>
        </>
      )}
    </ActionForm>
  );
}
