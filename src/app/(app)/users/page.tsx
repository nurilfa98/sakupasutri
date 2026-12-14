// Halaman /users (admin platform): daftar akun yang terdaftar.

import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TableSkeleton } from "@/components/page-skeletons";
import { userStatus } from "@/features/users/components/user-badges";
import { UsersTable } from "@/features/users/components/users-table";
import { listUsers } from "@/features/users/queries";
import { parseUserFilters } from "@/features/users/schemas";
import { requirePermission } from "@/lib/auth/dal";
import { formatShortDate } from "@/lib/dates";

export const metadata: Metadata = {
  title: "Pengguna",
};

export default function UsersPage({ searchParams }: PageProps<"/users">) {
  return (
    <>
      <PageHeader title="Pengguna" description="Akun yang terdaftar. Data keuangan mereka tidak terlihat dari sini." />
      <Suspense fallback={<TableSkeleton />}>
        <UsersContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function UsersContent({ searchParams }: Pick<PageProps<"/users">, "searchParams">) {
  await requirePermission("user:view");
  const filters = parseUserFilters(await searchParams);
  const users = await listUsers(filters);
  return (
    <UsersTable
      users={users.map((user) => ({
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        status: userStatus(user),
        createdAtLabel: formatShortDate(user.createdAt),
      }))}
      filters={filters}
    />
  );
}
