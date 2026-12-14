// Server Action langganan tahunan:
// - requestRenewal       : suami/istri meminta perpanjangan (kabar ke admin platform)
// - extendSubscription   : admin platform menambah 1 tahun setelah pembayaran diterima
// - cancelSubscription   : admin platform membatalkan perpanjangan terakhir (salah klik)
//
// Pembayarannya sendiri terjadi di luar aplikasi.

"use server";

import { and, eq, isNull, lt, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getHouseholdActor, NO_HOUSEHOLD } from "@/features/households/access";
import { createNotification } from "@/features/notifications/service";
import { logAudit } from "@/lib/audit";
import { verifySession } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { formatDateOnly, zonedDateString } from "@/lib/dates";
import { db, type Transaction } from "@/lib/db";
import { householdMembers, households, subscriptions, users } from "@/lib/db/schema";
import { getClientIp } from "@/lib/request";
import type { ActionResult } from "@/types/action-result";
import { nextYear } from "./period";
import { getSubscriptionDetail, type SubscriptionDetail } from "./queries";

const REQUEST_INTERVAL_MS = 24 * 60 * 60 * 1000;
const FORBIDDEN = { success: false, message: "Anda tidak memiliki akses." } as const;
const NOT_FOUND = { success: false, message: "Pengguna ini belum punya Ruang Keluarga." } as const;
const OK = { success: true, data: undefined } as const;

// Tetap boleh saat masa aktif habis. Paling banyak sekali sehari.
export async function requestRenewal(): Promise<ActionResult> {
  const actor = await getHouseholdActor();
  if (!actor) return NO_HOUSEHOLD;
  const { user, household } = actor;

  const sent = await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(households)
      .set({ renewalRequestedAt: new Date() })
      .where(
        and(
          eq(households.id, household.id),
          or(
            isNull(households.renewalRequestedAt),
            lt(households.renewalRequestedAt, new Date(Date.now() - REQUEST_INTERVAL_MS)),
          ),
        ),
      )
      .returning({ id: households.id });
    if (!updated) return false;
    const admins = await tx.select({ id: users.id }).from(users).where(eq(users.role, "SUPERADMIN"));
    for (const admin of admins) {
      await createNotification(
        {
          userId: admin.id,
          kind: "SUBSCRIPTION",
          title: `${user.fullName} meminta perpanjangan langganan`,
          body: user.email,
          href: `/users/${user.id}`,
        },
        tx,
      );
    }
    return true;
  });
  if (!sent) return { success: false, message: "Permintaan Anda sudah kami terima. Mohon ditunggu." };
  revalidatePath("/account/subscription");
  return OK;
}

export async function extendSubscription(userId: string): Promise<ActionResult> {
  return changeSubscription(userId, async (tx, detail, adminId) => {
    const { startsOn, endsOn } = nextYear(detail.plan.endsOn, zonedDateString(new Date()));
    await tx
      .insert(subscriptions)
      .values({ householdId: detail.householdId, startsOn, endsOn, createdBy: adminId, updatedBy: adminId });
    await tx.update(households).set({ renewalRequestedAt: null }).where(eq(households.id, detail.householdId));

    const members = await tx
      .select({ userId: householdMembers.userId })
      .from(householdMembers)
      .where(eq(householdMembers.householdId, detail.householdId));
    for (const member of members) {
      await createNotification(
        {
          userId: member.userId,
          kind: "SUBSCRIPTION",
          title: "Langganan diperpanjang",
          body: `Aktif sampai ${formatDateOnly(endsOn)}.`,
          href: "/account/subscription",
        },
        tx,
      );
    }
    return { action: "SUBSCRIPTION_EXTENDED", endsOn };
  });
}

// subscriptionId ikut dikirim supaya yang dibatalkan pasti yang dilihat admin.
export async function cancelSubscription(userId: string, subscriptionId: string): Promise<ActionResult> {
  return changeSubscription(userId, async (tx, detail) => {
    const latest = detail.history[0];
    if (!latest || latest.id !== subscriptionId) return null;
    await tx.delete(subscriptions).where(eq(subscriptions.id, latest.id));
    const after = await getSubscriptionDetail(detail.householdId, tx);
    return { action: "SUBSCRIPTION_CANCELLED", endsOn: after!.plan.endsOn };
  });
}

type Change = { action: "SUBSCRIPTION_EXTENDED" | "SUBSCRIPTION_CANCELLED"; endsOn: string };

async function changeSubscription(
  userId: string,
  change: (tx: Transaction, detail: SubscriptionDetail, adminId: string) => Promise<Change | null>,
): Promise<ActionResult> {
  const admin = await verifySession();
  if (!can(admin, "user:manage")) return FORBIDDEN;
  if (typeof userId !== "string" || userId.length > 36) return NOT_FOUND;
  const ip = await getClientIp();

  const result = await db.transaction(async (tx): Promise<ActionResult> => {
    const [membership] = await tx
      .select({ householdId: householdMembers.householdId })
      .from(householdMembers)
      .where(eq(householdMembers.userId, userId));
    if (!membership) return NOT_FOUND;
    // Dikunci: dua perpanjangan bersamaan tidak boleh dimulai dari tanggal yang sama.
    await tx
      .select({ id: households.id })
      .from(households)
      .where(eq(households.id, membership.householdId))
      .for("update");
    const detail = await getSubscriptionDetail(membership.householdId, tx);
    if (!detail) return NOT_FOUND;

    const changed = await change(tx, detail, admin.id);
    if (!changed) return { success: false, message: "Langganan sudah berubah. Muat ulang halaman ini." };
    await logAudit(
      {
        userId: admin.id,
        action: changed.action,
        entityName: "users",
        entityId: userId,
        oldValues: { subscriptionEndsOn: detail.plan.endsOn },
        newValues: { subscriptionEndsOn: changed.endsOn },
        ipAddress: ip,
      },
      tx,
    );
    return OK;
  });
  revalidatePath("/", "layout");
  return result;
}
