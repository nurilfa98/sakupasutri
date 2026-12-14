// Server Action Ruang Keluarga: buat, ganti nama, keluarkan pasangan / keluar.

"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { invalid } from "@/lib/action-errors";
import { addDays, TRIAL_DAYS } from "@/features/subscriptions/period";
import { logActivity } from "@/lib/activity";
import { verifySession } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { zonedDateString } from "@/lib/dates";
import { db, isUniqueViolation } from "@/lib/db";
import { householdMembers, households } from "@/lib/db/schema";
import type { ActionResult } from "@/types/action-result";
import { ADMIN_HAS_NO_FINANCE, getHouseholdActor, isReadOnly, NO_HOUSEHOLD, READ_ONLY } from "./access";
import { listHouseholdMembers } from "./queries";
import { createHouseholdSchema, updateHouseholdSchema } from "./schemas";

export async function createHousehold(_prevState: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const parsed = createHouseholdSchema.safeParse({ name: formData.get("name"), spouse: formData.get("spouse") });
  if (!parsed.success) return invalid(parsed.error);

  const user = await verifySession();
  if (!can(user, "finance:use")) return ADMIN_HAS_NO_FINANCE;
  const { name, spouse } = parsed.data;
  try {
    await db.transaction(async (tx) => {
      const [household] = await tx
        .insert(households)
        .values({
          name,
          trialEndsOn: addDays(zonedDateString(new Date()), TRIAL_DAYS),
          createdBy: user.id,
          updatedBy: user.id,
        })
        .returning({ id: households.id });
      await tx
        .insert(householdMembers)
        .values({ householdId: household.id, userId: user.id, memberRole: "OWNER", spouse });
      await logActivity({ householdId: household.id, userId: user.id, action: "HOUSEHOLD_CREATED", subject: name }, tx);
    });
  } catch (error) {
    // uq_household_members_user_id: tombol ditekan dua kali, atau sudah diundang.
    if (isUniqueViolation(error)) return { success: false, message: "Anda sudah punya Ruang Keluarga." };
    throw error;
  }
  revalidatePath("/", "layout");
  return { success: true, data: undefined };
}

export async function updateHousehold(_prevState: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const parsed = updateHouseholdSchema.safeParse({ name: formData.get("name") });
  if (!parsed.success) return invalid(parsed.error);
  const actor = await getHouseholdActor();
  if (!actor) return NO_HOUSEHOLD;

  if (isReadOnly(actor)) return READ_ONLY;

  const { user, household } = actor;
  const { name } = parsed.data;
  if (name !== household.name) {
    await db.transaction(async (tx) => {
      await tx.update(households).set({ name, updatedBy: user.id }).where(eq(households.id, household.id));
      await logActivity(
        {
          householdId: household.id,
          userId: user.id,
          action: "HOUSEHOLD_UPDATED",
          subject: name,
          oldValues: { name: household.name },
          newValues: { name },
        },
        tx,
      );
    });
  }
  revalidatePath("/", "layout");
  return { success: true, data: undefined };
}

// Pemilik mengeluarkan pasangannya, atau anggota keluar sendiri. Pemilik tidak
// bisa keluar dari ruangnya sendiri. Data aset tetap tersimpan di Ruang Keluarga.
export async function removeMember(userId: string): Promise<ActionResult> {
  const actor = await getHouseholdActor();
  if (!actor) return NO_HOUSEHOLD;
  const { user, household } = actor;

  const members = await listHouseholdMembers(household.id);
  const target = members.find((member) => member.userId === userId);
  if (!target || target.memberRole === "OWNER" || (household.memberRole !== "OWNER" && target.userId !== user.id)) {
    return { success: false, message: "Anggota ini tidak bisa dikeluarkan." };
  }

  await db.transaction(async (tx) => {
    await tx
      .delete(householdMembers)
      .where(and(eq(householdMembers.householdId, household.id), eq(householdMembers.userId, target.userId)));
    await logActivity(
      { householdId: household.id, userId: user.id, action: "MEMBER_REMOVED", subject: target.fullName },
      tx,
    );
  });
  revalidatePath("/", "layout");
  return { success: true, data: undefined };
}
