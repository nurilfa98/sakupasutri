// Tombol "Nonaktifkan/Aktifkan" dan "Hapus permanen" di detail pengguna (admin
// platform). Menghapus meminta email akunnya diketik ulang.

"use client";

import { useRouter } from "next/navigation";
import { ActionDialog } from "@/components/action-dialog";
import { ActionRow } from "@/components/action-row";
import { TextField } from "@/components/text-field";
import { deleteUser, setUserActive } from "../actions";

export function UserAccountActions({
  user,
  impact,
}: {
  user: { id: string; fullName: string; email: string; isActive: boolean };
  impact: string; // kalimat tentang data apa saja yang ikut hilang
}) {
  const router = useRouter();
  return (
    <div className="flex flex-col gap-6">
      <ActionRow
        title={user.isActive ? "Nonaktifkan akun" : "Aktifkan akun"}
        description={
          user.isActive
            ? "Pengguna langsung keluar dan tidak bisa masuk. Datanya tetap tersimpan."
            : "Pengguna bisa masuk lagi seperti biasa."
        }
      >
        <ActionDialog
          label={user.isActive ? "Nonaktifkan" : "Aktifkan"}
          variant="outline"
          title={user.isActive ? `Nonaktifkan ${user.fullName}?` : `Aktifkan ${user.fullName}?`}
          description={user.isActive ? "Anda bisa mengaktifkannya kembali kapan saja." : "Pengguna bisa masuk lagi."}
          confirmLabel={user.isActive ? "Nonaktifkan" : "Aktifkan"}
          successMessage={user.isActive ? "Akun dinonaktifkan." : "Akun diaktifkan kembali."}
          onConfirm={() => setUserActive(user.id, !user.isActive)}
        />
      </ActionRow>

      <ActionRow title="Hapus permanen" description={impact}>
        <ActionDialog
          label="Hapus akun"
          variant="destructive"
          title={`Hapus ${user.fullName} selamanya?`}
          description={`${impact} Tindakan ini tidak bisa dibatalkan. Ketik ${user.email} untuk melanjutkan.`}
          confirmLabel="Hapus selamanya"
          successMessage="Akun dan datanya dihapus."
          onConfirm={(formData) => deleteUser(user.id, formData)}
          onSuccess={() => router.push("/users")}
        >
          {(error) => <TextField name="email" label="Email akun" autoComplete="off" required error={error("email")} />}
        </ActionDialog>
      </ActionRow>
    </div>
  );
}
