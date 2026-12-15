// Beranda admin platform: yang perlu ditindaklanjuti lebih dulu, lalu jumlah
// pengguna dan masa aktif. Tidak ada data keuangan pengguna di sini.

import { BugIcon, CircleCheckBigIcon, ClockAlertIcon, CrownIcon } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { MenuItem, MenuList } from "@/components/menu-list";
import { countNewErrorGroups } from "@/features/error-logs/queries";
import { planSummary } from "@/features/subscriptions/labels";
import { REMINDER_DAYS } from "@/features/subscriptions/period";
import { listHouseholdPlans } from "@/features/subscriptions/queries";
import { StatusBadge, userStatus } from "@/features/users/components/user-badges";
import { summarizeUsers } from "@/features/users/queries";
import { requirePermission } from "@/lib/auth/dal";
import { formatDateTime, formatShortDate } from "@/lib/dates";

const LIST_LIMIT = 5;

export async function AdminHome() {
  await requirePermission("user:view");
  const [users, households, newErrors] = await Promise.all([
    summarizeUsers(LIST_LIMIT),
    listHouseholdPlans(),
    countNewErrorGroups(),
  ]);

  const requests = households
    .flatMap(({ renewalRequestedAt, ...rest }) => (renewalRequestedAt ? [{ ...rest, renewalRequestedAt }] : []))
    .sort((a, b) => a.renewalRequestedAt.getTime() - b.renewalRequestedAt.getTime());
  const active = households.filter(({ plan }) => !plan.isReadOnly);
  const expiring = active
    .filter(({ plan, renewalRequestedAt }) => plan.daysLeft <= REMINDER_DAYS && !renewalRequestedAt)
    .sort((a, b) => a.plan.daysLeft - b.plan.daysLeft);
  const subscribed = active.filter(({ plan }) => plan.kind === "SUBSCRIBED").length;

  return (
    <>
      <PageHeader title="Beranda admin" description="Ringkasan pengguna, langganan, dan error aplikasi" />

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Pengguna" value={users.total} note={`${users.recent} baru dalam 7 hari`} />
        <Stat label="Masa coba" value={active.length - subscribed} note="Ruang Keluarga" />
        <Stat label="Berlangganan" value={subscribed} note="Ruang Keluarga" />
        <Stat label="Masa aktif habis" value={households.length - active.length} note="Ruang Keluarga" />
      </dl>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-5">
          {requests.length > 0 || newErrors > 0 ? (
            <MenuList title="Perlu ditindaklanjuti">
              {requests.map(({ ownerId, ownerName, renewalRequestedAt }) => (
                <MenuItem
                  key={ownerId}
                  href={`/users/${ownerId}`}
                  icon={CrownIcon}
                  title={`${ownerName} minta perpanjangan`}
                  description={formatDateTime(renewalRequestedAt)}
                />
              ))}
              {newErrors > 0 && (
                <MenuItem
                  href="/error-logs"
                  icon={BugIcon}
                  title={`${newErrors} error baru`}
                  description="Masalah teknis yang belum diperiksa"
                />
              )}
            </MenuList>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border bg-card p-4">
              <CircleCheckBigIcon className="size-6 shrink-0 text-gain" />
              <p className="text-sm font-semibold">Tidak ada yang perlu ditindaklanjuti</p>
            </div>
          )}

          {expiring.length > 0 && (
            <MenuList title={`Habis dalam ${REMINDER_DAYS} hari`}>
              {expiring.slice(0, LIST_LIMIT).map(({ ownerId, ownerName, plan }) => (
                <MenuItem
                  key={ownerId}
                  href={`/users/${ownerId}`}
                  icon={ClockAlertIcon}
                  title={ownerName}
                  description={planSummary(plan)}
                />
              ))}
            </MenuList>
          )}
        </div>

        <section className="flex min-w-0 flex-col gap-2">
          <h2 className="px-1 text-sm font-bold text-muted-foreground">Pendaftar terbaru</h2>
          {users.latest.length > 0 ? (
            <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
              {users.latest.map((user) => (
                <li key={user.id}>
                  <Link
                    href={`/users/${user.id}`}
                    className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 outline-none hover:bg-brand-soft focus-visible:bg-brand-soft"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-semibold">{user.fullName}</span>
                      <span className="truncate text-sm text-muted-foreground">
                        Daftar {formatShortDate(user.createdAt)}
                      </span>
                    </span>
                    <StatusBadge status={userStatus(user)} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">
              Belum ada yang mendaftar.
            </p>
          )}
        </section>
      </div>
    </>
  );
}

function Stat({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div className="flex flex-col rounded-2xl border bg-card p-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-extrabold tabular-nums">{value}</dd>
      <dd className="text-sm text-muted-foreground">{note}</dd>
    </div>
  );
}
