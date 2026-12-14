// Tombol admin platform: perpanjang 1 tahun dan batalkan perpanjangan terakhir.

"use client";

import { ActionDialog } from "@/components/action-dialog";
import { cancelSubscription, extendSubscription } from "../actions";

export function ExtendButton({ userId, untilLabel }: { userId: string; untilLabel: string }) {
  return (
    <ActionDialog
      label="Perpanjang 1 tahun"
      title="Perpanjang 1 tahun?"
      description={`Lakukan setelah pembayaran diterima. Masa aktif menjadi sampai ${untilLabel}, berlaku untuk suami dan istri.`}
      confirmLabel="Perpanjang"
      successMessage="Langganan diperpanjang."
      onConfirm={() => extendSubscription(userId)}
    />
  );
}

export function CancelButton({ userId, subscriptionId }: { userId: string; subscriptionId: string }) {
  return (
    <ActionDialog
      label="Batalkan"
      variant="destructive"
      title="Batalkan perpanjangan ini?"
      description="Masa aktif kembali seperti sebelum diperpanjang. Data penggunanya tidak berubah."
      confirmLabel="Batalkan perpanjangan"
      successMessage="Perpanjangan dibatalkan."
      onConfirm={() => cancelSubscription(userId, subscriptionId)}
    />
  );
}
