// Tombol "Minta perpanjangan" milik suami/istri; kabarnya masuk ke lonceng admin
// platform.

"use client";

import { ActionDialog } from "@/components/action-dialog";
import { requestRenewal } from "../actions";

export function RenewalButton() {
  return (
    <ActionDialog
      label="Minta perpanjangan"
      size="lg"
      className="w-full sm:w-auto"
      title="Minta perpanjangan 1 tahun?"
      description="Kami akan mengirim cara pembayarannya ke email akun Anda."
      confirmLabel="Kirim permintaan"
      successMessage="Permintaan terkirim."
      onConfirm={() => requestRenewal()}
    />
  );
}
