// Kartu "Hapus akun" di Akun → Keamanan: pengguna menghapus akunnya sendiri.
// Konfirmasinya mengetik ulang email, ditambah password bila akunnya punya (akun
// Google-saja tidak punya). `blocked` terisi bila penghapusan belum boleh dilakukan
// (misalnya pemilik yang masih punya pasangan); tombolnya mati dan alasannya tampil.

"use client";

import { ActionDialog } from "@/components/action-dialog";
import { PasswordInput } from "@/components/password-input";
import { TextField } from "@/components/text-field";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { deleteOwnAccount } from "../actions";

export function DeleteOwnAccount({
  email,
  hasPassword,
  impact,
  blocked,
}: {
  email: string;
  hasPassword: boolean;
  impact: string; // kalimat tentang data apa saja yang ikut hilang
  blocked?: string;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-muted-foreground">{blocked ?? impact}</p>
      <div className="shrink-0">
        <ActionDialog
          label="Hapus"
          variant="destructive"
          disabled={!!blocked}
          title="Hapus akun Anda selamanya?"
          description={`Tindakan ini tidak bisa dibatalkan. Ketik ${email}${hasPassword ? " dan masukkan password Anda" : ""} untuk melanjutkan.`}
          confirmLabel="Hapus selamanya"
          successMessage="Akun dan datanya dihapus."
          onConfirm={deleteOwnAccount}
          // Muat ulang penuh seperti logout: tidak ada sisa data akun di memori browser.
          onSuccess={() => window.location.replace("/login")}
        >
          {(error) => (
            <>
              <TextField name="email" label="Email Anda" autoComplete="off" required error={error("email")} />
              {hasPassword && (
                <Field data-invalid={!!error("password")}>
                  <FieldLabel htmlFor="delete-account-password">Password Anda</FieldLabel>
                  <PasswordInput
                    id="delete-account-password"
                    name="password"
                    autoComplete="current-password"
                    aria-invalid={!!error("password")}
                    required
                  />
                  <FieldError>{error("password")}</FieldError>
                </Field>
              )}
            </>
          )}
        </ActionDialog>
      </div>
    </div>
  );
}
