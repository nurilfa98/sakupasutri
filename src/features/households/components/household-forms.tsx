// Form Ruang Keluarga: membuat baru (langkah pertama setelah daftar), mengganti
// nama, dan tombol mengeluarkan anggota.

"use client";

import { useRouter } from "next/navigation";
import { ActionDialog } from "@/components/action-dialog";
import { ActionForm } from "@/components/action-form";
import { ChoiceCards } from "@/components/choice-cards";
import { FormField, TextField } from "@/components/text-field";
import { createHousehold, removeMember, updateHousehold } from "../actions";
import { SPOUSE_LABELS, SPOUSES } from "../constants";

export function CreateHouseholdForm() {
  return (
    <ActionForm
      action={createHousehold}
      submitLabel="Buat Ruang Keluarga"
      successMessage="Ruang Keluarga siap dipakai."
    >
      {(error) => (
        <>
          <TextField
            name="name"
            label="Nama Ruang Keluarga"
            placeholder="Misalnya: Keluarga Budi & Ani"
            autoComplete="off"
            required
            error={error("name")}
          />
          <FormField id="spouse" label="Anda sebagai" error={error("spouse")}>
            <ChoiceCards
              name="spouse"
              label="Anda sebagai"
              options={SPOUSES.map((value) => ({ value, label: SPOUSE_LABELS[value] }))}
            />
          </FormField>
        </>
      )}
    </ActionForm>
  );
}

export function RenameHouseholdForm({ name }: { name: string }) {
  return (
    <ActionForm action={updateHousehold} submitLabel="Simpan nama" successMessage="Nama Ruang Keluarga disimpan.">
      {(error) => (
        <TextField
          name="name"
          label="Nama Ruang Keluarga"
          defaultValue={name}
          autoComplete="off"
          required
          error={error("name")}
        />
      )}
    </ActionForm>
  );
}

export function RemoveMemberButton({
  userId,
  fullName,
  isSelf,
}: {
  userId: string;
  fullName: string;
  isSelf: boolean;
}) {
  const router = useRouter();
  return (
    <ActionDialog
      label={isSelf ? "Keluar dari ruang ini" : "Keluarkan"}
      variant="destructive"
      size="sm"
      title={isSelf ? "Keluar dari Ruang Keluarga?" : `Keluarkan ${fullName}?`}
      description={
        isSelf
          ? "Anda tidak bisa melihat data di sini lagi. Catatan aset Anda tetap tersimpan di Ruang Keluarga."
          : "Orang ini tidak bisa melihat data Ruang Keluarga lagi. Catatan asetnya tetap tersimpan."
      }
      confirmLabel={isSelf ? "Keluar" : "Keluarkan"}
      successMessage={isSelf ? "Anda sudah keluar dari Ruang Keluarga." : "Anggota dikeluarkan."}
      onConfirm={() => removeMember(userId)}
      onSuccess={() => isSelf && router.push("/")}
    />
  );
}
