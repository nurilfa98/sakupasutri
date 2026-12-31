// Form tambah / ubah akun aset.

"use client";

import { ActionForm } from "@/components/action-form";
import { ChoiceCards } from "@/components/choice-cards";
import { OptionSelect } from "@/components/option-select";
import { FormField, TextField } from "@/components/text-field";
import { saveAsset } from "../actions";
import { ASSET_KIND_LABELS, ASSET_KINDS, OWNERSHIP_LABELS, type Ownership } from "../constants";

export type AssetFormValues = { id: string; name: string; kind: string; ownership: Ownership; note: string | null };

// `ownerships` = pilihan "Milik" yang boleh dipakai orang ini (aset sendiri dan bersama).
export function AssetForm({
  asset,
  defaultOwnership,
  ownerships,
}: {
  asset?: AssetFormValues;
  defaultOwnership: Ownership;
  ownerships: readonly Ownership[];
}) {
  return (
    <ActionForm
      action={saveAsset}
      hidden={asset ? { assetId: asset.id } : undefined}
      submitLabel={asset ? "Simpan perubahan" : "Tambah aset"}
      successMessage={asset ? "Aset disimpan." : "Aset ditambahkan."}
      successHref={asset ? undefined : "/assets"}
    >
      {(error) => (
        <>
          <TextField
            name="name"
            label="Nama"
            placeholder="Misalnya: Bank BCA"
            defaultValue={asset?.name}
            autoComplete="off"
            required
            error={error("name")}
          />
          <FormField id="kind" label="Jenis" error={error("kind")}>
            <OptionSelect
              id="kind"
              name="kind"
              options={ASSET_KINDS.map((value) => ({ value, label: ASSET_KIND_LABELS[value] }))}
              defaultValue={asset?.kind}
              placeholder="Pilih jenis"
              required
              aria-invalid={!!error("kind")}
            />
          </FormField>
          <FormField id="ownership" label="Milik" error={error("ownership")}>
            <ChoiceCards
              name="ownership"
              label="Milik"
              options={ownerships.map((value) => ({ value, label: OWNERSHIP_LABELS[value] }))}
              defaultValue={asset?.ownership ?? defaultOwnership}
            />
          </FormField>
          <TextField
            name="note"
            label="Catatan"
            placeholder="Misalnya: untuk dana darurat"
            defaultValue={asset?.note ?? ""}
            autoComplete="off"
            error={error("note")}
          />
        </>
      )}
    </ActionForm>
  );
}
