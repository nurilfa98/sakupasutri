// Pengingat harian untuk suami & istri, dipanggil cron app/api/cron/reminders:
// - catat saldo: awal bulan, bila ia belum mencatat saldo asetnya sendiri bulan itu
// - masa aktif : 14 dan 3 hari sebelum masa coba/langganan habis, lalu sesudah habis
//
// Setiap pengingat punya jendela 3 hari, sehingga cron yang gagal sehari masih
// tersusul besoknya. dedupeKey menjaga kabarnya tetap sekali.

import "server-only";
import { and, eq, exists, max, sql } from "drizzle-orm";
import { planOf, type Plan } from "@/features/subscriptions/period";
import { formatDateOnly, zonedDateString } from "@/lib/dates";
import { db } from "@/lib/db";
import {
  assetAccounts,
  assetBalances,
  balancePeriods,
  householdMembers,
  households,
  subscriptions,
} from "@/lib/db/schema";
import { formatPeriod } from "@/lib/periods";
import { createNotifications, type NewNotification } from "./service";

const WINDOW_DAYS = 3;
const PLAN_THRESHOLDS = [14, 3, -1]; // sisa hari; -1 = sehari sesudah habis

export async function sendReminders(now = new Date()) {
  const today = zonedDateString(now);
  const period = `${today.slice(0, 7)}-01`;
  const isStartOfMonth = Number(today.slice(8)) <= WINDOW_DAYS;

  const members = await db
    .select({
      userId: householdMembers.userId,
      trialEndsOn: households.trialEndsOn,
      subscribedUntil: max(subscriptions.endsOn),
      // Suami hanya mengisi aset suami (dan istri aset istri), jadi pengingatnya per orang.
      hasAssets: sql<boolean>`${exists(
        db
          .select({ id: assetAccounts.id })
          .from(assetAccounts)
          .where(
            and(
              eq(assetAccounts.householdId, households.id),
              eq(assetAccounts.isActive, true),
              eq(assetAccounts.ownership, householdMembers.spouse),
            ),
          ),
      )}`,
      hasBalance: sql<boolean>`${exists(
        db
          .select({ id: assetBalances.id })
          .from(assetBalances)
          .innerJoin(balancePeriods, eq(balancePeriods.id, assetBalances.balancePeriodId))
          .innerJoin(assetAccounts, eq(assetAccounts.id, assetBalances.assetAccountId))
          .where(
            and(
              eq(balancePeriods.householdId, households.id),
              eq(balancePeriods.periodDate, period),
              eq(assetAccounts.ownership, householdMembers.spouse),
            ),
          ),
      )}`,
    })
    .from(householdMembers)
    .innerJoin(households, eq(households.id, householdMembers.householdId))
    .leftJoin(subscriptions, eq(subscriptions.householdId, households.id))
    .groupBy(householdMembers.id, households.id);

  const items: NewNotification[] = [];
  for (const { userId, trialEndsOn, subscribedUntil, hasAssets, hasBalance } of members) {
    const plan = planOf(trialEndsOn, subscribedUntil, today);
    if (isStartOfMonth && hasAssets && !hasBalance && !plan.isReadOnly) {
      items.push({
        userId,
        kind: "BALANCE",
        title: `Waktunya catat saldo ${formatPeriod(period)}`,
        body: "Isi saldo setiap aset bulan ini.",
        href: "/balances",
        dedupeKey: `BALANCE:${period}`,
      });
    }
    const threshold = PLAN_THRESHOLDS.find((days) => plan.daysLeft <= days && plan.daysLeft > days - WINDOW_DAYS);
    if (threshold !== undefined) {
      items.push({
        userId,
        kind: "SUBSCRIPTION",
        ...planMessage(plan),
        href: "/account/subscription",
        dedupeKey: `PLAN:${plan.endsOn}:${threshold}`,
      });
    }
  }
  return { sent: await createNotifications(items) };
}

function planMessage({ kind, endsOn, daysLeft, isReadOnly }: Plan) {
  const name = kind === "TRIAL" ? "Masa coba" : "Langganan";
  if (isReadOnly) {
    return { title: `${name} sudah habis`, body: "Data Anda aman, dan tetap bisa dilihat serta diunduh." };
  }
  return {
    title: daysLeft === 0 ? `${name} berakhir hari ini` : `${name} tinggal ${daysLeft} hari`,
    body: `Aktif sampai ${formatDateOnly(endsOn)}. Setelah itu data hanya bisa dilihat dan diunduh.`,
  };
}
