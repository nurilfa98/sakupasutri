// Server Action Dana Titipan: dana, uang masuk/keluar, pinjaman, dan cicilan.
// Hanya pengelola (suami/istri pemilik dana) yang boleh; keluarga besar selalu
// ditolak oleh getManagedFund().
//
// Semua perubahan uang berjalan di changeFund(): baris dana dikunci, perubahan
// ditulis, lalu sisa uang dihitung ulang. Bila menjadi minus, seluruhnya batal.
// Aturan ini tetap berlaku walau suami dan istri mencatat bersamaan.

"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  getHouseholdActor,
  getManagedFund,
  isReadOnly,
  NO_HOUSEHOLD,
  NOT_MANAGER,
  READ_ONLY,
} from "@/features/households/access";
import { fieldError, invalid } from "@/lib/action-errors";
import { diffValues, logActivity } from "@/lib/activity";
import { db, isForeignKeyViolation, isUniqueViolation, type Transaction } from "@/lib/db";
import {
  activityLogs,
  entrustedFunds,
  fundLoans,
  fundPlacements,
  fundTransactions,
  invitations,
  loanRepayments,
} from "@/lib/db/schema";
import { formatRupiah } from "@/lib/format";
import type { ActionResult } from "@/types/action-result";
import { summarizeFund } from "./ledger";
import { notifyViewers } from "./notify-viewers";
import { discardProofs, readProof, storeProof, type ProofInput } from "./proofs";
import { PLACEMENT_PREFIX } from "./constants";
import { getLoan, getTransaction, listPlacementTargets } from "./queries";
import { fundSchema, idSchema, loanSchema, placementsSchema, repaymentSchema, transactionSchema } from "./schemas";

type Failure = Extract<ActionResult, { success: false }>;
type Managed = NonNullable<Awaited<ReturnType<typeof getManagedFund>>>;

const NOT_FOUND = { success: false, message: "Catatan tidak ditemukan. Mungkin sudah dihapus." } as const;
const OK = { success: true, data: undefined } as const;

// ---------------------------------------------------------------------------
// Dana
// ---------------------------------------------------------------------------

// fundId kosong = buat baru.
export async function saveFund(
  _prevState: ActionResult<{ id: string }> | undefined,
  formData: FormData,
): Promise<ActionResult<{ id: string }>> {
  const parsed = fundSchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    holder: formData.get("holder"),
  });
  if (!parsed.success) return invalid(parsed.error);

  const fundId = formData.get("fundId");
  const managed = fundId ? await getManagedFund(fundId) : null;
  if (fundId && !managed) return NOT_MANAGER;
  const actor = managed ?? (await getHouseholdActor());
  if (!actor) return NO_HOUSEHOLD;
  if (isReadOnly(actor)) return READ_ONLY;
  const { user, household } = actor;
  const data = parsed.data;

  try {
    const id = await db.transaction(async (tx) => {
      if (!managed) {
        const [created] = await tx
          .insert(entrustedFunds)
          .values({ ...data, householdId: household.id, createdBy: user.id, updatedBy: user.id })
          .returning({ id: entrustedFunds.id });
        await logActivity(
          {
            householdId: household.id,
            entrustedFundId: created.id,
            userId: user.id,
            action: "FUND_CREATED",
            subject: data.name,
          },
          tx,
        );
        return created.id;
      }
      const { oldValues, newValues, changed } = diffValues(managed.fund, data);
      if (changed) {
        await tx
          .update(entrustedFunds)
          .set({ ...data, updatedBy: user.id })
          .where(eq(entrustedFunds.id, managed.fund.id));
        await logActivity(
          { ...logBase(managed), action: "FUND_UPDATED", subject: data.name, oldValues, newValues },
          tx,
        );
      }
      return managed.fund.id;
    });
    revalidatePath("/", "layout");
    return { success: true, data: { id } };
  } catch (error) {
    if (isUniqueViolation(error)) return fieldError("name", "Nama ini sudah dipakai dana lain");
    throw error;
  }
}

// Hanya dana yang masih kosong. Dana berisi catatan atau yang masih dipantau
// keluarga ditolak database (foreign key RESTRICT).
export async function deleteFund(fundId: string): Promise<ActionResult> {
  const managed = await getManagedFund(fundId);
  if (!managed) return NOT_MANAGER;
  if (isReadOnly(managed)) return READ_ONLY;
  const { user, household, fund } = managed;
  try {
    await db.transaction(async (tx) => {
      await tx.delete(fundPlacements).where(eq(fundPlacements.entrustedFundId, fund.id));
      await tx.delete(invitations).where(eq(invitations.entrustedFundId, fund.id));
      await tx.delete(activityLogs).where(eq(activityLogs.entrustedFundId, fund.id));
      await tx.delete(entrustedFunds).where(eq(entrustedFunds.id, fund.id));
      await logActivity({ householdId: household.id, userId: user.id, action: "FUND_DELETED", subject: fund.name }, tx);
    });
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      return {
        success: false,
        message: "Dana ini sudah berisi catatan atau masih dipantau keluarga, jadi tidak bisa dihapus.",
      };
    }
    throw error;
  }
  revalidatePath("/", "layout");
  return OK;
}

// Di aset mana uang dana ini disimpan. Semua aset dikirim sekaligus; yang kosong
// atau 0 berarti tidak menyimpan titipan. Sisanya dianggap ada di aset cair.
// Catatannya hanya untuk suami & istri: tanpa entrustedFundId, karena memuat nama aset.
export async function savePlacements(_prevState: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const entries = [...formData.entries()]
    .filter(([name, value]) => name.startsWith(PLACEMENT_PREFIX) && typeof value === "string")
    .slice(0, 200);
  const parsed = placementsSchema.safeParse(Object.fromEntries(entries));
  if (!parsed.success) return invalid(parsed.error);
  const managed = await getManagedFund(formData.get("fundId"));
  if (!managed) return NOT_MANAGER;
  if (isReadOnly(managed)) return READ_ONLY;
  const { user, household, fund } = managed;

  const targets = await listPlacementTargets(fund);
  const wanted = new Map<string, number>();
  for (const [name, amount] of Object.entries(parsed.data)) {
    const target = targets.find(({ id }) => `${PLACEMENT_PREFIX}${id}` === name);
    if (!target) return { success: false, message: "Aset tidak ditemukan atau tidak bisa menyimpan dana ini." };
    if (amount > 0) wanted.set(target.id, amount);
  }
  const total = [...wanted.values()].reduce((sum, amount) => sum + amount, 0);

  try {
    await db.transaction(async (tx) => {
      // Dikunci agar sisa uang tidak berubah di tengah pengecekan.
      await tx
        .select({ id: entrustedFunds.id })
        .from(entrustedFunds)
        .where(eq(entrustedFunds.id, fund.id))
        .for("update");
      const { held } = await summarizeFund(fund.id, tx);
      if (total > held) {
        throw new Rejected(
          fieldError("total", `Jumlahnya melebihi uang yang dipegang sekarang, ${formatRupiah(held)}.`),
        );
      }

      const oldValues: Record<string, unknown> = {};
      const newValues: Record<string, unknown> = {};
      for (const target of targets) {
        const next = wanted.get(target.id) ?? 0;
        if (next === target.amount) continue;
        oldValues[target.name] = target.amount || null;
        newValues[target.name] = next || null;
        if (target.amount === 0) {
          await tx.insert(fundPlacements).values({
            entrustedFundId: fund.id,
            assetAccountId: target.id,
            amount: next,
            createdBy: user.id,
            updatedBy: user.id,
          });
        } else if (next === 0) {
          await tx
            .delete(fundPlacements)
            .where(and(eq(fundPlacements.entrustedFundId, fund.id), eq(fundPlacements.assetAccountId, target.id)));
        } else {
          await tx
            .update(fundPlacements)
            .set({ amount: next, updatedBy: user.id })
            .where(and(eq(fundPlacements.entrustedFundId, fund.id), eq(fundPlacements.assetAccountId, target.id)));
        }
      }
      if (Object.keys(newValues).length > 0) {
        await logActivity(
          {
            householdId: household.id,
            userId: user.id,
            action: "PLACEMENTS_SAVED",
            subject: fund.name,
            oldValues,
            newValues,
          },
          tx,
        );
      }
    });
  } catch (error) {
    if (error instanceof Rejected) return error.failure;
    throw error;
  }
  revalidatePath("/", "layout");
  return OK;
}

// ---------------------------------------------------------------------------
// Uang masuk & keluar
// ---------------------------------------------------------------------------

// transactionId kosong = catatan baru.
export async function saveTransaction(_prevState: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const direction = formData.get("direction");
  const parsed = transactionSchema.safeParse({
    direction,
    amount: formData.get("amount"),
    transactionDate: formData.get("transactionDate"),
    description: formData.get("description"),
    category: direction === "IN" ? null : formData.get("category"),
    counterparty: formData.get("counterparty") ?? "",
  });
  if (!parsed.success) return invalid(parsed.error);
  const managed = await getManagedFund(formData.get("fundId"));
  if (!managed) return NOT_MANAGER;
  if (isReadOnly(managed)) return READ_ONLY;
  const data = parsed.data;

  return saveWithProof(managed, formData, async (tx, proof, proofLog) => {
    const { user, fund } = managed;
    const id = formData.get("transactionId");
    if (!id) {
      await tx
        .insert(fundTransactions)
        .values({ ...data, ...proof, entrustedFundId: fund.id, createdBy: user.id, updatedBy: user.id });
      await logActivity(
        {
          ...logBase(managed),
          action: "TRANSACTION_CREATED",
          subject: data.description,
          newValues: { ...withoutNull(data), ...proofLog },
        },
        tx,
      );
      await notifyViewers(tx, fund, data.direction);
      return {};
    }
    const existing = await getTransaction(fund.id, String(id).slice(0, 36), tx);
    // Arah (masuk/keluar) tidak bisa diubah; hapus lalu catat ulang.
    if (!existing || existing.direction !== data.direction) return { failure: NOT_FOUND };
    const { oldValues, newValues, changed } = diffValues(existing, data);
    if (!changed && !proof) return {};
    await tx
      .update(fundTransactions)
      .set({ ...data, ...proof, updatedBy: user.id })
      .where(eq(fundTransactions.id, existing.id));
    await logActivity(
      {
        ...logBase(managed),
        action: "TRANSACTION_UPDATED",
        subject: existing.description,
        oldValues,
        newValues: { ...newValues, ...proofLog },
      },
      tx,
    );
    return { replacedProof: existing.proofKey };
  });
}

export async function deleteTransaction(fundId: string, transactionId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(transactionId);
  const managed = await getManagedFund(fundId);
  if (!managed) return NOT_MANAGER;
  if (isReadOnly(managed)) return READ_ONLY;
  if (!id.success) return NOT_FOUND;

  return changeFund(managed, async (tx) => {
    const existing = await getTransaction(managed.fund.id, id.data, tx);
    if (!existing) return { failure: NOT_FOUND };
    await tx.delete(fundTransactions).where(eq(fundTransactions.id, existing.id));
    await logActivity(
      {
        ...logBase(managed),
        action: "TRANSACTION_DELETED",
        subject: existing.description,
        oldValues: withoutNull({
          direction: existing.direction,
          amount: existing.amount,
          transactionDate: existing.transactionDate,
          category: existing.category,
          counterparty: existing.counterparty,
        }),
      },
      tx,
    );
    return { replacedProof: existing.proofKey };
  });
}

// ---------------------------------------------------------------------------
// Pinjaman & cicilan
// ---------------------------------------------------------------------------

// loanId kosong = pinjaman baru.
export async function saveLoan(_prevState: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const parsed = loanSchema.safeParse({
    borrowerName: formData.get("borrowerName"),
    amount: formData.get("amount"),
    loanDate: formData.get("loanDate"),
    purpose: formData.get("purpose"),
    dueDate: formData.get("dueDate") ?? "",
  });
  if (!parsed.success) return invalid(parsed.error);
  const managed = await getManagedFund(formData.get("fundId"));
  if (!managed) return NOT_MANAGER;
  if (isReadOnly(managed)) return READ_ONLY;
  const data = parsed.data;

  return saveWithProof(managed, formData, async (tx, proof, proofLog) => {
    const { user, fund } = managed;
    const id = formData.get("loanId");
    if (!id) {
      await tx
        .insert(fundLoans)
        .values({ ...data, ...proof, entrustedFundId: fund.id, createdBy: user.id, updatedBy: user.id });
      await logActivity(
        {
          ...logBase(managed),
          action: "LOAN_CREATED",
          subject: data.borrowerName,
          newValues: { ...withoutNull(data), ...proofLog },
        },
        tx,
      );
      await notifyViewers(tx, fund, "LOAN");
      return {};
    }
    const existing = await getLoan(fund.id, String(id).slice(0, 36), tx);
    if (!existing) return { failure: NOT_FOUND };
    if (data.amount < existing.repaid) {
      return { failure: fieldError("amount", `Sudah dikembalikan ${formatRupiah(existing.repaid)}`) };
    }
    const { oldValues, newValues, changed } = diffValues(existing, data);
    if (!changed && !proof) return {};
    await tx
      .update(fundLoans)
      .set({ ...data, ...proof, updatedBy: user.id })
      .where(eq(fundLoans.id, existing.id));
    await logActivity(
      {
        ...logBase(managed),
        action: "LOAN_UPDATED",
        subject: existing.borrowerName,
        oldValues,
        newValues: { ...newValues, ...proofLog },
      },
      tx,
    );
    return { replacedProof: existing.proofKey };
  });
}

// Pinjaman yang sudah punya cicilan ditolak database; hapus cicilannya dulu.
export async function deleteLoan(fundId: string, loanId: string): Promise<ActionResult> {
  const id = idSchema.safeParse(loanId);
  const managed = await getManagedFund(fundId);
  if (!managed) return NOT_MANAGER;
  if (isReadOnly(managed)) return READ_ONLY;
  if (!id.success) return NOT_FOUND;

  try {
    return await changeFund(managed, async (tx) => {
      const existing = await getLoan(managed.fund.id, id.data, tx);
      if (!existing) return { failure: NOT_FOUND };
      await tx.delete(fundLoans).where(eq(fundLoans.id, existing.id));
      await logActivity(
        {
          ...logBase(managed),
          action: "LOAN_DELETED",
          subject: existing.borrowerName,
          oldValues: withoutNull({
            amount: existing.amount,
            loanDate: existing.loanDate,
            purpose: existing.purpose,
            dueDate: existing.dueDate,
          }),
        },
        tx,
      );
      return { replacedProof: existing.proofKey };
    });
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      return { success: false, message: "Pinjaman ini sudah punya cicilan. Hapus cicilannya dulu." };
    }
    throw error;
  }
}

export async function addRepayment(_prevState: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const parsed = repaymentSchema.safeParse({
    amount: formData.get("amount"),
    repaymentDate: formData.get("repaymentDate"),
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return invalid(parsed.error);
  const managed = await getManagedFund(formData.get("fundId"));
  if (!managed) return NOT_MANAGER;
  if (isReadOnly(managed)) return READ_ONLY;
  const data = parsed.data;

  return saveWithProof(managed, formData, async (tx, proof, proofLog) => {
    const { user, fund } = managed;
    const loan = await getLoan(fund.id, String(formData.get("loanId")).slice(0, 36), tx);
    if (!loan) return { failure: NOT_FOUND };
    if (data.amount > loan.remaining) {
      return {
        failure: fieldError(
          "amount",
          loan.remaining === 0 ? "Pinjaman ini sudah lunas" : `Sisa pinjaman tinggal ${formatRupiah(loan.remaining)}`,
        ),
      };
    }
    if (loan.loanDate && data.repaymentDate < loan.loanDate) {
      return { failure: fieldError("repaymentDate", "Tanggal cicilan tidak boleh sebelum tanggal pinjam") };
    }
    await tx
      .insert(loanRepayments)
      .values({ ...data, ...proof, fundLoanId: loan.id, createdBy: user.id, updatedBy: user.id });
    await logActivity(
      {
        ...logBase(managed),
        action: "REPAYMENT_CREATED",
        subject: loan.borrowerName,
        newValues: { ...withoutNull(data), ...proofLog },
      },
      tx,
    );
    await notifyViewers(tx, fund, "REPAYMENT");
    return {};
  });
}

export async function deleteRepayment(fundId: string, loanId: string, repaymentId: string): Promise<ActionResult> {
  const ids = idSchema.array().safeParse([loanId, repaymentId]);
  const managed = await getManagedFund(fundId);
  if (!managed) return NOT_MANAGER;
  if (isReadOnly(managed)) return READ_ONLY;
  if (!ids.success) return NOT_FOUND;

  return changeFund(managed, async (tx) => {
    const loan = await getLoan(managed.fund.id, ids.data[0], tx);
    if (!loan) return { failure: NOT_FOUND };
    const [removed] = await tx
      .delete(loanRepayments)
      .where(and(eq(loanRepayments.id, ids.data[1]), eq(loanRepayments.fundLoanId, loan.id)))
      .returning();
    if (!removed) return { failure: NOT_FOUND };
    await logActivity(
      {
        ...logBase(managed),
        action: "REPAYMENT_DELETED",
        subject: loan.borrowerName,
        oldValues: { amount: removed.amount, repaymentDate: removed.repaymentDate },
      },
      tx,
    );
    return { replacedProof: removed.proofKey };
  });
}

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

type ChangeOutcome = { failure?: Failure; replacedProof?: string | null };

// Membatalkan transaksi database sambil membawa pesan untuk user.
class Rejected extends Error {
  constructor(readonly failure: Failure) {
    super(failure.message);
  }
}

async function changeFund(
  managed: Managed,
  change: (tx: Transaction) => Promise<ChangeOutcome>,
): Promise<ActionResult> {
  try {
    const { replacedProof } = await db.transaction(async (tx) => {
      const fundId = managed.fund.id;
      await tx
        .select({ id: entrustedFunds.id })
        .from(entrustedFunds)
        .where(eq(entrustedFunds.id, fundId))
        .for("update");
      const before = await summarizeFund(fundId, tx);
      const outcome = await change(tx);
      if (outcome.failure) throw new Rejected(outcome.failure);
      const after = await summarizeFund(fundId, tx);
      if (after.held < 0) {
        throw new Rejected({
          success: false,
          message: `Uang titipan tidak cukup. Yang dipegang sekarang ${formatRupiah(before.held)}.`,
        });
      }
      return outcome;
    });
    discardProofs([replacedProof]);
  } catch (error) {
    if (error instanceof Rejected) return error.failure;
    throw error;
  }
  revalidatePath("/", "layout");
  return OK;
}

// changeFund + unggah bukti. File diunggah sebelum transaksi (supaya kunci baris
// tidak tertahan oleh jaringan) dan dibuang lagi bila penyimpanan gagal.
async function saveWithProof(
  managed: Managed,
  formData: FormData,
  change: (
    tx: Transaction,
    proof: Awaited<ReturnType<typeof storeProof>>,
    proofLog: Record<string, string>,
  ) => Promise<ChangeOutcome>,
): Promise<ActionResult> {
  const input = await readProof(formData);
  if ("error" in input) return fieldError("proof", input.error);
  const proof = await storeProof(managed.fund.id, input);

  let result: ActionResult;
  try {
    result = await changeFund(managed, async (tx) => {
      const outcome = await change(tx, proof, describeProof(input));
      // Bukti lama hanya dibuang bila memang diganti atau dihapus.
      return proof ? outcome : { ...outcome, replacedProof: null };
    });
  } catch (error) {
    discardProofs([proof?.proofKey]);
    throw error;
  }
  if (!result.success) discardProofs([proof?.proofKey]);
  return result;
}

function describeProof(input: ProofInput): Record<string, string> {
  if (input.file) return { proof: "Dilampirkan" };
  return input.remove ? { proof: "Dihapus" } : {};
}

function logBase({ user, household, fund }: Managed) {
  return { householdId: household.id, entrustedFundId: fund.id, userId: user.id };
}

function withoutNull(values: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== null));
}
