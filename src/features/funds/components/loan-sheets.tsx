// Panel "Catat cicilan" dan "Ubah" pada halaman detail pinjaman. Formnya dibuka
// dari tombol supaya halaman tidak memanjang ke bawah.

"use client";

import { PencilIcon, PlusIcon } from "lucide-react";
import { FormSheet } from "@/components/form-sheet";
import { DeleteLoan } from "./delete-buttons";
import { LoanForm, RepaymentForm } from "./fund-forms";

export function RepaymentSheet({
  fundId,
  loanId,
  remaining,
  today,
}: {
  fundId: string;
  loanId: string;
  remaining: number;
  today: string;
}) {
  return (
    <FormSheet
      title="Catat cicilan"
      triggerLabel="Catat cicilan"
      triggerIcon={<PlusIcon />}
      triggerSize="lg"
      triggerClassName="w-full"
    >
      {(close) => (
        <RepaymentForm fundId={fundId} loanId={loanId} remaining={remaining} today={today} onSuccess={close} />
      )}
    </FormSheet>
  );
}

export function LoanEditSheet({
  fundId,
  today,
  held,
  loan,
  canDelete,
}: {
  fundId: string;
  today: string;
  held: number;
  loan: NonNullable<Parameters<typeof LoanForm>[0]["loan"]>;
  canDelete: boolean; // pinjaman yang sudah punya cicilan tidak bisa dihapus
}) {
  return (
    <FormSheet
      title="Ubah data pinjaman"
      triggerLabel="Ubah"
      triggerIcon={<PencilIcon />}
      triggerVariant="outline"
      triggerClassName="border-transparent bg-brand-soft text-brand-soft-foreground hover:bg-brand-soft dark:border-transparent dark:bg-brand-soft dark:hover:bg-brand-soft"
      wide
    >
      {(close) => (
        <LoanForm
          fundId={fundId}
          today={today}
          held={held}
          loan={loan}
          onSuccess={close}
          footer={canDelete && <DeleteLoan fundId={fundId} id={loan.id} borrowerName={loan.borrowerName} />}
        />
      )}
    </FormSheet>
  );
}
