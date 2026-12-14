// Form Dana Titipan untuk pengelola: dana, uang masuk/keluar, pinjaman, cicilan.

"use client";

import { useState } from "react";
import { ActionForm } from "@/components/action-form";
import { ChoiceCards } from "@/components/choice-cards";
import { DatePicker } from "@/components/date-picker";
import { NumberInput } from "@/components/number-input";
import { OptionSelect } from "@/components/option-select";
import { FormField, TextField } from "@/components/text-field";
import { SPOUSE_LABELS, SPOUSES, type Spouse } from "@/features/households/constants";
import { formatRupiah } from "@/lib/format";
import { addRepayment, saveFund, saveLoan, saveTransaction } from "../actions";
import { FUND_CATEGORIES, FUND_CATEGORY_LABELS, type FundDirection } from "../constants";
import { ProofField } from "./proof-field";

// `id` diisi bila satu halaman memuat dua form (cicilan & ubah pinjaman), supaya
// label menunjuk ke isian yang benar.
function AmountField({
  id = "amount",
  label = "Jumlah",
  defaultValue,
  description,
  error,
}: {
  id?: string;
  label?: string;
  defaultValue?: number;
  description?: string;
  error?: string;
}) {
  return (
    <FormField id={id} label={label} description={description} error={error}>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-bold text-muted-foreground">
          Rp
        </span>
        <NumberInput
          id={id}
          name="amount"
          defaultValue={defaultValue}
          thousandSeparator
          min={0}
          required
          placeholder="0"
          aria-invalid={!!error}
          className="h-14 pl-10 text-2xl font-extrabold tabular-nums md:text-2xl"
        />
      </div>
    </FormField>
  );
}

export function FundForm({
  fund,
  defaultHolder,
}: {
  fund?: { id: string; name: string; description: string | null; holder: Spouse };
  defaultHolder: Spouse;
}) {
  return (
    <ActionForm
      action={saveFund}
      hidden={fund ? { fundId: fund.id } : undefined}
      submitLabel={fund ? "Simpan perubahan" : "Buat dana titipan"}
      successMessage={fund ? "Dana titipan disimpan." : "Dana titipan dibuat."}
      successHref={fund ? undefined : (data) => `/funds/${data.id}`}
    >
      {(error) => (
        <>
          <TextField
            name="name"
            label="Nama"
            placeholder="Misalnya: Uang Keluarga"
            defaultValue={fund?.name}
            autoComplete="off"
            required
            error={error("name")}
          />
          <TextField
            name="description"
            label="Keterangan"
            placeholder="Misalnya: hasil jual tanah warisan"
            defaultValue={fund?.description ?? ""}
            autoComplete="off"
            error={error("description")}
          />
          <FormField
            id="holder"
            label="Uangnya dipegang siapa?"
            description="Titipan ini dikurangkan dari kekayaan bersih orang tersebut."
            error={error("holder")}
          >
            <ChoiceCards
              name="holder"
              label="Uangnya dipegang siapa?"
              options={SPOUSES.map((value) => ({ value, label: SPOUSE_LABELS[value] }))}
              defaultValue={fund?.holder ?? defaultHolder}
            />
          </FormField>
        </>
      )}
    </ActionForm>
  );
}

export function TransactionForm({
  fundId,
  direction,
  today,
  transaction,
}: {
  fundId: string;
  direction: FundDirection;
  today: string;
  transaction?: {
    id: string;
    amount: number;
    transactionDate: string | null;
    description: string;
    category: string | null;
    counterparty: string | null;
    proofHref: string | null;
  };
}) {
  const isOut = direction === "OUT";
  return (
    <ActionForm
      action={saveTransaction}
      hidden={{ fundId, direction, ...(transaction && { transactionId: transaction.id }) }}
      submitLabel={transaction ? "Simpan perubahan" : isOut ? "Catat uang keluar" : "Catat uang masuk"}
      successMessage="Catatan disimpan."
      successHref={`/funds/${fundId}`}
    >
      {(error) => (
        <>
          <AmountField defaultValue={transaction?.amount} error={error("amount")} />
          <TextField
            name="description"
            label="Untuk apa"
            placeholder={isOut ? "Misalnya: perbaikan atap dapur" : "Misalnya: titipan awal"}
            defaultValue={transaction?.description}
            autoComplete="off"
            required
            error={error("description")}
          />
          {isOut && (
            <FormField id="category" label="Kategori" error={error("category")}>
              <OptionSelect
                id="category"
                name="category"
                options={FUND_CATEGORIES.map((value) => ({ value, label: FUND_CATEGORY_LABELS[value] }))}
                defaultValue={transaction?.category ?? ""}
                placeholder="Pilih kategori"
                required
                aria-invalid={!!error("category")}
              />
            </FormField>
          )}
          <FormField
            id="transactionDate"
            label="Tanggal"
            description={transaction && !transaction.transactionDate ? "Catatan lama ini belum bertanggal." : undefined}
            error={error("transactionDate")}
          >
            <DatePicker
              id="transactionDate"
              name="transactionDate"
              defaultValue={transaction ? (transaction.transactionDate ?? "") : today}
              max={today}
              required
              aria-invalid={!!error("transactionDate")}
            />
          </FormField>
          <TextField
            name="counterparty"
            label={isOut ? "Diberikan kepada" : "Dari siapa"}
            defaultValue={transaction?.counterparty ?? ""}
            autoComplete="off"
            error={error("counterparty")}
          />
          <ProofField currentHref={transaction?.proofHref} error={error("proof")} />
        </>
      )}
    </ActionForm>
  );
}

export function LoanForm({
  fundId,
  today,
  held,
  loan,
}: {
  fundId: string;
  today: string;
  held: number;
  loan?: {
    id: string;
    borrowerName: string;
    amount: number;
    loanDate: string | null;
    purpose: string;
    dueDate: string | null;
    proofHref: string | null;
  };
}) {
  return (
    <ActionForm
      action={saveLoan}
      hidden={{ fundId, ...(loan && { loanId: loan.id }) }}
      submitLabel={loan ? "Simpan perubahan" : "Catat pinjaman"}
      successMessage="Pinjaman disimpan."
      successHref={loan ? undefined : `/funds/${fundId}/loans`}
    >
      {(error) => (
        <>
          <TextField
            name="borrowerName"
            label="Siapa yang meminjam"
            defaultValue={loan?.borrowerName}
            autoComplete="off"
            required
            error={error("borrowerName")}
          />
          <AmountField
            defaultValue={loan?.amount}
            description={loan ? undefined : `Uang yang dipegang sekarang ${formatRupiah(held)}.`}
            error={error("amount")}
          />
          <TextField
            name="purpose"
            label="Untuk apa"
            placeholder="Misalnya: servis mobil"
            defaultValue={loan?.purpose}
            autoComplete="off"
            required
            error={error("purpose")}
          />
          <FormField id="loanDate" label="Tanggal pinjam" error={error("loanDate")}>
            <DatePicker
              id="loanDate"
              name="loanDate"
              defaultValue={loan ? (loan.loanDate ?? "") : today}
              max={today}
              required
              aria-invalid={!!error("loanDate")}
            />
          </FormField>
          <FormField id="dueDate" label="Janji dikembalikan" error={error("dueDate")}>
            <DatePicker
              id="dueDate"
              name="dueDate"
              defaultValue={loan?.dueDate ?? ""}
              placeholder="Belum ditentukan"
              aria-invalid={!!error("dueDate")}
            />
          </FormField>
          <ProofField currentHref={loan?.proofHref} error={error("proof")} />
        </>
      )}
    </ActionForm>
  );
}

export function RepaymentForm({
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
  // Key baru mengosongkan form setelah cicilan tersimpan.
  const [version, setVersion] = useState(0);
  return (
    <ActionForm
      key={version}
      action={addRepayment}
      hidden={{ fundId, loanId }}
      submitLabel="Catat cicilan"
      successMessage="Cicilan dicatat."
      onSuccess={() => setVersion((current) => current + 1)}
    >
      {(error) => (
        <>
          <AmountField
            id="repaymentAmount"
            label="Jumlah yang dikembalikan"
            description={`Sisa pinjaman ${formatRupiah(remaining)}.`}
            error={error("amount")}
          />
          <FormField id="repaymentDate" label="Tanggal" error={error("repaymentDate")}>
            <DatePicker
              id="repaymentDate"
              name="repaymentDate"
              defaultValue={today}
              max={today}
              required
              aria-invalid={!!error("repaymentDate")}
            />
          </FormField>
          <TextField name="note" label="Catatan" autoComplete="off" error={error("note")} />
          <ProofField id="repaymentProof" error={error("proof")} />
        </>
      )}
    </ActionForm>
  );
}
