// Form membuat tautan undangan. Setelah jadi, tautannya bisa dikirim lewat
// WhatsApp atau disalin. Tautan hanya tampil sekali karena server menyimpan
// hash-nya saja.

"use client";

import { MessageCircleIcon } from "lucide-react";
import { useState } from "react";
import { ActionForm } from "@/components/action-form";
import { CopyButton } from "@/components/copy-button";
import { TextField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { useOnLeave } from "@/hooks/use-on-leave";
import { PRODUCT_NAME } from "@/lib/brand";
import { createInvitation, type InvitationLink } from "../actions";

export function InviteForm({ fund, inviterName }: { fund?: { id: string; name: string }; inviterName: string }) {
  const [link, setLink] = useState<InvitationLink | null>(null);
  useOnLeave(() => setLink(null));

  if (link) {
    const message = fund
      ? `Halo ${link.inviteeName}, ini ${inviterName}. Silakan lihat catatan pemakaian "${fund.name}" di ${PRODUCT_NAME}: ${link.url}`
      : `Halo ${link.inviteeName}, yuk catat keuangan kita berdua di ${PRODUCT_NAME}: ${link.url}`;
    return (
      <div className="flex flex-col gap-4 rounded-2xl bg-brand-soft p-4 text-brand-soft-foreground">
        <div>
          <p className="font-bold">Undangan untuk {link.inviteeName} siap dikirim</p>
          <p className="text-sm">
            {link.emailed && "Email undangan juga sedang dikirim. "}Berlaku 7 hari, untuk satu orang. Tautan ini tidak
            ditampilkan lagi setelah halaman ditutup.
          </p>
        </div>
        <p className="rounded-lg bg-card p-3 text-sm break-all text-foreground select-all">{link.url}</p>
        <div className="flex flex-wrap gap-2">
          <Button
            nativeButton={false}
            render={
              <a
                href={`https://wa.me/?text=${encodeURIComponent(message)}`}
                target="_blank"
                rel="noopener noreferrer"
              />
            }
          >
            <MessageCircleIcon />
            Kirim lewat WhatsApp
          </Button>
          <CopyButton value={link.url} label="Salin tautan" showLabel />
          <Button variant="ghost" onClick={() => setLink(null)}>
            Buat undangan lain
          </Button>
        </div>
      </div>
    );
  }

  return (
    <ActionForm
      action={createInvitation}
      hidden={fund ? { fundId: fund.id } : undefined}
      submitLabel="Buat undangan"
      pendingLabel="Membuat..."
      onSuccess={setLink}
    >
      {(error) => (
        <>
          <TextField
            name="inviteeName"
            label={fund ? "Nama anggota keluarga" : "Nama pasangan"}
            placeholder={fund ? "Misalnya: Tante Rina" : undefined}
            autoComplete="off"
            required
            error={error("inviteeName")}
          />
          <TextField
            name="email"
            label="Email"
            type="email"
            autoComplete="off"
            description="Kosongkan bila ingin mengirim tautannya sendiri lewat WhatsApp."
            error={error("email")}
          />
        </>
      )}
    </ActionForm>
  );
}
