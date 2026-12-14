// Riwayat perubahan. Pemanggil wajib sudah memastikan hak bacanya
// (features/households/access.ts).

import "server-only";
import { desc, eq, type SQL } from "drizzle-orm";
import { io } from "next/cache";
import { formatDateOnly, formatDateTime } from "@/lib/dates";
import { db } from "@/lib/db";
import { activityLogs, users } from "@/lib/db/schema";
import { formatRupiah } from "@/lib/format";
import { ACTIVITY_FIELDS, ACTIVITY_LABELS } from "./constants";

const LIMIT = 200;

export type ActivityItem = {
  id: string;
  actorName: string;
  sentence: string;
  subject: string;
  timeLabel: string;
  changes: { label: string; before: string | null; after: string | null }[];
};

// Riwayat satu dana titipan: dilihat pengelola DAN keluarga besar.
export async function listFundActivity(fundId: string): Promise<ActivityItem[]> {
  return listActivity(eq(activityLogs.entrustedFundId, fundId));
}

async function listActivity(where: SQL): Promise<ActivityItem[]> {
  await io();
  const rows = await db
    .select({
      id: activityLogs.id,
      actorName: users.fullName,
      action: activityLogs.action,
      subject: activityLogs.subject,
      oldValues: activityLogs.oldValues,
      newValues: activityLogs.newValues,
      createdAt: activityLogs.createdAt,
    })
    .from(activityLogs)
    .leftJoin(users, eq(users.id, activityLogs.userId))
    .where(where)
    .orderBy(desc(activityLogs.createdAt))
    .limit(LIMIT);

  return rows.map((row) => ({
    id: row.id,
    actorName: row.actorName ?? "Akun terhapus",
    sentence: (ACTIVITY_LABELS as Record<string, string>)[row.action] ?? row.action,
    subject: row.subject,
    timeLabel: formatDateTime(row.createdAt),
    changes: describeChanges(asRecord(row.oldValues), asRecord(row.newValues)),
  }));
}

function describeChanges(oldValues: Record<string, unknown>, newValues: Record<string, unknown>) {
  const order = Object.keys(ACTIVITY_FIELDS);
  const rank = (key: string) => (order.includes(key) ? order.indexOf(key) : order.length);
  return [...new Set([...Object.keys(oldValues), ...Object.keys(newValues)])]
    .sort((a, b) => rank(a) - rank(b))
    .map((key) => ({
      label: ACTIVITY_FIELDS[key]?.label ?? key,
      before: key in oldValues ? show(key, oldValues[key]) : null,
      after: key in newValues ? show(key, newValues[key]) : null,
    }));
}

function show(key: string, value: unknown): string {
  if (value === null || value === undefined || value === "") return "-";
  const format = ACTIVITY_FIELDS[key]?.format;
  if (typeof value === "number") return formatRupiah(value);
  if (format === "DATE") return formatDateOnly(String(value));
  if (format && typeof format === "object") return format[String(value)] ?? String(value);
  return String(value);
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
}
