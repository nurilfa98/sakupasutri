// Server Action saldo: simpan saldo untuk satu bulan, dan kirim pengingat ke pasangan.

"use server";

import { and, eq, inArray, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { canManageAsset, type Ownership } from "@/features/assets/constants";
import { getHouseholdActor, isReadOnly, NO_HOUSEHOLD, READ_ONLY } from "@/features/households/access";
import { createNotifications } from "@/features/notifications/service";
import { logActivity } from "@/lib/activity";
import { zonedDateString } from "@/lib/dates";
import { db } from "@/lib/db";
import { assetAccounts, assetBalances, balancePeriods, householdMembers } from "@/lib/db/schema";
import { formatPeriod } from "@/lib/periods";
import type { ActionResult } from "@/types/action-result";
import { saveBalancesSchema, type SaveBalancesInput } from "./schemas";

export async function saveBalances(input: SaveBalancesInput): Promise<ActionResult> {
  const parsed = saveBalancesSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: "Saldo tidak valid. Muat ulang halaman lalu coba lagi." };
  const { period, entries } = parsed.data;
  if (period > zonedDateString(new Date())) {
    return { success: false, message: "Bulan yang belum tiba belum bisa dicatat." };
  }

  const actor = await getHouseholdActor();
  if (!actor) return NO_HOUSEHOLD;
  if (isReadOnly(actor)) return READ_ONLY;
  const { user, household } = actor;

  const accounts = await db
    .select({ id: assetAccounts.id, name: assetAccounts.name, ownership: assetAccounts.ownership })
    .from(assetAccounts)
    .where(
      and(
        eq(assetAccounts.householdId, household.id),
        inArray(
          assetAccounts.id,
          entries.map((entry) => entry.accountId),
        ),
      ),
    );
  const names = new Map(accounts.map((account) => [account.id, account.name]));
  // Suami tidak mengisi saldo aset istri, begitu juga sebaliknya (aset bersama boleh keduanya).
  if (accounts.some((account) => !canManageAsset(household.spouse, account.ownership as Ownership))) {
    return { success: false, message: "Anda hanya bisa mencatat saldo aset sendiri dan aset bersama." };
  }
  if (entries.some((entry) => !names.has(entry.accountId))) {
    return { success: false, message: "Ada akun yang sudah dihapus. Muat ulang halaman lalu coba lagi." };
  }
  if (entries.every((entry) => entry.amount === null)) {
    return { success: false, message: "Isi minimal satu saldo." };
  }

  await db.transaction(async (tx) => {
    // Baris bulan ini dibuat bila belum ada, lalu dikunci: suami dan istri bisa
    // menyimpan bulan yang sama bersamaan.
    await tx
      .insert(balancePeriods)
      .values({ householdId: household.id, periodDate: period, createdBy: user.id, updatedBy: user.id })
      .onConflictDoNothing();
    const [row] = await tx
      .select({ id: balancePeriods.id })
      .from(balancePeriods)
      .where(and(eq(balancePeriods.householdId, household.id), eq(balancePeriods.periodDate, period)))
      .for("update");

    const saved = new Map(
      (
        await tx
          .select({ accountId: assetBalances.assetAccountId, amount: assetBalances.amount })
          .from(assetBalances)
          .where(eq(assetBalances.balancePeriodId, row.id))
      ).map((balance) => [balance.accountId, balance.amount]),
    );

    const oldValues: Record<string, unknown> = {};
    const newValues: Record<string, unknown> = {};
    for (const { accountId, amount, shown } of entries) {
      const existing = saved.get(accountId);
      // Tidak disentuh user dan sudah tersimpan: biarkan, supaya angka yang baru
      // saja disimpan pasangan tidak tertimpa angka lama dari layar ini.
      if (existing !== undefined && amount === shown) continue;
      if (amount === (existing ?? null)) continue;

      const ofBalance = and(eq(assetBalances.balancePeriodId, row.id), eq(assetBalances.assetAccountId, accountId));
      if (amount === null) {
        await tx.delete(assetBalances).where(ofBalance);
      } else if (existing === undefined) {
        await tx.insert(assetBalances).values({
          balancePeriodId: row.id,
          assetAccountId: accountId,
          amount,
          createdBy: user.id,
          updatedBy: user.id,
        });
      } else {
        await tx.update(assetBalances).set({ amount, updatedBy: user.id }).where(ofBalance);
      }
      const name = names.get(accountId)!;
      if (existing !== undefined) oldValues[name] = existing;
      newValues[name] = amount;
    }

    if (Object.keys(newValues).length > 0) {
      await tx.update(balancePeriods).set({ updatedBy: user.id }).where(eq(balancePeriods.id, row.id));
      await logActivity(
        {
          householdId: household.id,
          userId: user.id,
          action: "BALANCE_SAVED",
          subject: formatPeriod(period),
          oldValues,
          newValues,
        },
        tx,
      );
    }
  });

  revalidatePath("/", "layout");
  return { success: true, data: undefined };
}

// Pengingat dari aplikasi (lonceng + HP, tanpa email) agar pasangan mencatat saldo asetnya.
// Sekali sehari per pasangan: yang kedua kalinya di hari yang sama ditolak dengan sopan.
export async function remindSpouse(): Promise<ActionResult> {
  const actor = await getHouseholdActor();
  if (!actor) return NO_HOUSEHOLD;
  if (isReadOnly(actor)) return READ_ONLY;
  const { user, household } = actor;

  const [partner] = await db
    .select({ userId: householdMembers.userId })
    .from(householdMembers)
    .where(and(eq(householdMembers.householdId, household.id), ne(householdMembers.spouse, household.spouse)))
    .limit(1);
  if (!partner) return { success: false, message: "Pasangan Anda belum bergabung di Ruang Keluarga ini." };

  const sent = await createNotifications([
    {
      userId: partner.userId,
      kind: "BALANCE",
      title: `${user.fullName.split(" ")[0]} mengingatkan Anda`,
      body: "Saldo aset Anda bulan ini belum dicatat.",
      href: "/balances",
      dedupeKey: `BALANCE_NUDGE:${zonedDateString(new Date())}`,
    },
  ]);
  if (sent === 0) return { success: false, message: "Pengingat hari ini sudah terkirim. Coba lagi besok." };
  return { success: true, data: undefined };
}
