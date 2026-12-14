// Kalimat status masa aktif, dipakai halaman pengguna dan admin platform.

import "server-only";
import { formatDateOnly } from "@/lib/dates";
import type { Plan } from "./period";

export const PLAN_LABELS: Record<Plan["kind"], string> = { TRIAL: "Masa coba", SUBSCRIBED: "Langganan tahunan" };

export function planSummary(plan: Plan) {
  return plan.isReadOnly
    ? `${PLAN_LABELS[plan.kind]} habis ${formatDateOnly(plan.endsOn)}`
    : `${PLAN_LABELS[plan.kind]} sampai ${formatDateOnly(plan.endsOn)}`;
}
