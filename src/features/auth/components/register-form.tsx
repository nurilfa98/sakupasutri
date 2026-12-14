// Form daftar: cukup nama dan email. Setelah berhasil, form diganti petunjuk
// membuka email, yang berisi password sementara.

"use client";

import Link from "next/link";
import { useState } from "react";
import { ActionForm } from "@/components/action-form";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { useOnLeave } from "@/hooks/use-on-leave";
import { withNext } from "@/lib/safe-path";
import { register } from "../actions";
import { CheckEmailNotice } from "./check-email-notice";

export function RegisterForm({ next }: { next: string }) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  useOnLeave(() => setSentTo(null));
  if (sentTo) {
    return (
      <>
        <CheckEmailNotice>
          Kami mengirim email ke <strong className="break-all">{sentTo}</strong>. Isinya password sementara untuk masuk,
          berlaku 24 jam. Setelah masuk, Anda membuat password sendiri.
        </CheckEmailNotice>
        <Button size="lg" nativeButton={false} render={<Link href={withNext("/login", next)} />}>
          Masuk
        </Button>
      </>
    );
  }

  return (
    <ActionForm
      action={register}
      hidden={{ next }}
      submitLabel="Daftar"
      pendingLabel="Mendaftarkan..."
      onSuccess={(data) => setSentTo(data.email)}
    >
      {(error) => (
        <>
          <TextField name="fullName" label="Nama lengkap" autoComplete="name" required error={error("fullName")} />
          <TextField
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
            placeholder="nama@example.com"
            description="Password sementara dikirim ke email ini."
            required
            error={error("email")}
          />
        </>
      )}
    </ActionForm>
  );
}
