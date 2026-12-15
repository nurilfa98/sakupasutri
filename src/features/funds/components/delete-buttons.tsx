// Tombol hapus untuk dana, catatan, pinjaman, dan cicilan.

"use client";

import { Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { ActionDialog } from "@/components/action-dialog";
import { ActionRow } from "@/components/action-row";
import { deleteFund, deleteLoan, deleteRepayment, deleteTransaction } from "../actions";

const VISIBLE_IN_HISTORY = "Penghapusan ini tetap tercatat di Riwayat dan terlihat oleh keluarga.";

export function DeleteTransaction({ fundId, id, title }: { fundId: string; id: string; title: string }) {
  const router = useRouter();
  return (
    <ActionRow title="Hapus catatan" description={VISIBLE_IN_HISTORY}>
      <ActionDialog
        label="Hapus"
        variant="destructive"
        title={`Hapus "${title}"?`}
        description={VISIBLE_IN_HISTORY}
        confirmLabel="Hapus"
        successMessage="Catatan dihapus."
        onConfirm={() => deleteTransaction(fundId, id)}
        onSuccess={() => router.push(`/funds/${fundId}`)}
      />
    </ActionRow>
  );
}

// Hanya tombol (tanpa baris penjelasan): dipasang di baris tombol form ubah pinjaman.
// Penjelasan bahwa penghapusan tetap tercatat ada di dialog konfirmasinya.
export function DeleteLoan({ fundId, id, borrowerName }: { fundId: string; id: string; borrowerName: string }) {
  const router = useRouter();
  return (
    <ActionDialog
      label="Hapus pinjaman"
      icon={<Trash2Icon />}
      showLabel
      size="lg"
      variant="destructive"
      className="w-full sm:ml-auto sm:w-auto"
      title={`Hapus pinjaman ${borrowerName}?`}
      description={VISIBLE_IN_HISTORY}
      confirmLabel="Hapus"
      successMessage="Pinjaman dihapus."
      onConfirm={() => deleteLoan(fundId, id)}
      onSuccess={() => router.push(`/funds/${fundId}/loans`)}
    />
  );
}

export function DeleteRepayment({ fundId, loanId, id }: { fundId: string; loanId: string; id: string }) {
  return (
    <ActionDialog
      label="Hapus cicilan"
      icon={<Trash2Icon />}
      variant="ghost"
      title="Hapus cicilan ini?"
      description={VISIBLE_IN_HISTORY}
      confirmLabel="Hapus"
      successMessage="Cicilan dihapus."
      onConfirm={() => deleteRepayment(fundId, loanId, id)}
    />
  );
}

export function DeleteFund({ fundId, name }: { fundId: string; name: string }) {
  const router = useRouter();
  return (
    <ActionRow
      title="Hapus dana titipan"
      description="Hanya bisa bila belum ada catatan dan tidak ada keluarga yang memantau."
    >
      <ActionDialog
        label="Hapus"
        variant="destructive"
        title={`Hapus ${name}?`}
        description="Dana titipan ini hilang dari daftar."
        confirmLabel="Hapus"
        successMessage="Dana titipan dihapus."
        onConfirm={() => deleteFund(fundId)}
        onSuccess={() => router.push("/funds")}
      />
    </ActionRow>
  );
}
