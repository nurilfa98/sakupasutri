// Bagian "Langganan" di detail pengguna (admin platform).

import { ActionRow } from "@/components/action-row";
import { formatDateOnly, formatDateTime, zonedDateString } from "@/lib/dates";
import { planSummary } from "../labels";
import { nextYear } from "../period";
import type { SubscriptionDetail } from "../queries";
import { CancelButton, ExtendButton } from "./manage-buttons";

export function ManageSubscription({ userId, subscription }: { userId: string; subscription: SubscriptionDetail }) {
  const { plan, history, renewalRequestedAt } = subscription;
  const next = nextYear(plan.endsOn, zonedDateString(new Date()));
  return (
    <div className="flex flex-col gap-6">
      <ActionRow
        title={planSummary(plan)}
        description={
          renewalRequestedAt
            ? `Meminta perpanjangan pada ${formatDateTime(renewalRequestedAt)}`
            : "Belum ada permintaan perpanjangan"
        }
      >
        <ExtendButton userId={userId} untilLabel={formatDateOnly(next.endsOn)} />
      </ActionRow>
      {history.map((item, index) => (
        <ActionRow
          key={item.id}
          title={`${formatDateOnly(item.startsOn)} – ${formatDateOnly(item.endsOn)}`}
          description={`Diperpanjang ${formatDateTime(item.createdAt)}`}
        >
          {index === 0 && <CancelButton userId={userId} subscriptionId={item.id} />}
        </ActionRow>
      ))}
    </div>
  );
}
