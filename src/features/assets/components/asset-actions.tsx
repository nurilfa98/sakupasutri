// Tombol tutup/buka dan hapus akun aset.

"use client";

import { useRouter } from "next/navigation";
import { ActionDialog } from "@/components/action-dialog";
import { ActionRow } from "@/components/action-row";
import { deleteAsset, setAssetActive } from "../actions";

export function AssetActions({
  asset,
  hasHistory,
}: {
  asset: { id: string; name: string; isActive: boolean };
  hasHistory: boolean;
}) {
  const router = useRouter();
  if (!hasHistory) {
    return (
      <ActionRow title="Hapus aset" description="Aset ini belum punya catatan saldo, jadi boleh dihapus.">
        <ActionDialog
          label="Hapus"
          variant="destructive"
          title={`Hapus ${asset.name}?`}
          description="Aset dihapus dari daftar."
          confirmLabel="Hapus"
          successMessage="Aset dihapus."
          onConfirm={() => deleteAsset(asset.id)}
          onSuccess={() => router.push("/assets")}
        />
      </ActionRow>
    );
  }
  return (
    <ActionRow
      title={asset.isActive ? "Tutup aset" : "Buka lagi"}
      description={
        asset.isActive
          ? "Tidak ditanyakan lagi saat mencatat saldo. Riwayatnya tetap tersimpan."
          : "Aset muncul lagi saat mencatat saldo."
      }
    >
      <ActionDialog
        label={asset.isActive ? "Tutup" : "Buka lagi"}
        variant="outline"
        title={asset.isActive ? `Tutup ${asset.name}?` : `Buka lagi ${asset.name}?`}
        description={asset.isActive ? "Anda bisa membukanya lagi kapan saja." : "Saldonya bisa dicatat lagi."}
        confirmLabel={asset.isActive ? "Tutup aset" : "Buka lagi"}
        successMessage={asset.isActive ? "Aset ditutup." : "Aset dibuka lagi."}
        onConfirm={() => setAssetActive(asset.id, !asset.isActive)}
      />
    </ActionRow>
  );
}
