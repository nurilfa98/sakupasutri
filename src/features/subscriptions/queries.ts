// Query langganan. Halaman pengguna memakai householdId dari access.ts; admin
// platform wajib sudah lolos requirePermission("user:view").

import "server-only";
import { and, desc, eq, max } from "drizzle-orm";
import { io } from "next/cache";
import { db, type Executor } from "@/lib/db";
import { householdMembers, households, subscriptions, users } from "@/lib/db/schema";
import { zonedDateString } from "@/lib/dates";
import { planOf, type Plan } from "./period";

export type Subscription = { id: string; startsOn: string; endsOn: string; createdAt: Date };

export type SubscriptionDetail = {
  householdId: string;
  plan: Plan;
  renewalRequestedAt: Date | null;
  history: Subscription[]; // terbaru dulu
};

export async function getSubscriptionDetail(
  householdId: string,
  executor: Executor = db,
): Promise<SubscriptionDetail | null> {
  await io();
  const [household] = await executor
    .select({ trialEndsOn: households.trialEndsOn, renewalRequestedAt: households.renewalRequestedAt })
    .from(households)
    .where(eq(households.id, householdId));
  if (!household) return null;
  const history = await executor
    .select({
      id: subscriptions.id,
      startsOn: subscriptions.startsOn,
      endsOn: subscriptions.endsOn,
      createdAt: subscriptions.createdAt,
    })
    .from(subscriptions)
    .where(eq(subscriptions.householdId, householdId))
    .orderBy(desc(subscriptions.endsOn));
  return {
    householdId,
    plan: planOf(household.trialEndsOn, history[0]?.endsOn ?? null, zonedDateString(new Date())),
    renewalRequestedAt: household.renewalRequestedAt,
    history,
  };
}

export type HouseholdPlan = {
  ownerId: string;
  ownerName: string;
  renewalRequestedAt: Date | null;
  plan: Plan;
};

// Masa aktif semua Ruang Keluarga, untuk beranda admin platform. Yang diambil hanya
// pemilik dan tanggalnya; nama ruang dan isinya tidak.
export async function listHouseholdPlans(): Promise<HouseholdPlan[]> {
  await io();
  const today = zonedDateString(new Date());
  const rows = await db
    .select({
      ownerId: users.id,
      ownerName: users.fullName,
      renewalRequestedAt: households.renewalRequestedAt,
      trialEndsOn: households.trialEndsOn,
      subscribedUntil: max(subscriptions.endsOn),
    })
    .from(households)
    .innerJoin(
      householdMembers,
      and(eq(householdMembers.householdId, households.id), eq(householdMembers.memberRole, "OWNER")),
    )
    .innerJoin(users, eq(users.id, householdMembers.userId))
    .leftJoin(subscriptions, eq(subscriptions.householdId, households.id))
    .groupBy(households.id, users.id);
  return rows.map(({ trialEndsOn, subscribedUntil, ...row }) => ({
    ...row,
    plan: planOf(trialEndsOn, subscribedUntil, today),
  }));
}

// Untuk admin platform, yang membuka halaman per akun.
export async function getSubscriptionOfUser(userId: string): Promise<SubscriptionDetail | null> {
  await io();
  const [membership] = await db
    .select({ householdId: householdMembers.householdId })
    .from(householdMembers)
    .where(eq(householdMembers.userId, userId));
  return membership ? getSubscriptionDetail(membership.householdId) : null;
}
