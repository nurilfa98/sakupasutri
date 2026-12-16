// Data table daftar pengguna untuk admin platform (components/data-table).
// Filter Status diterapkan server lewat URL; pencarian nama/email di browser.

"use client";

import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { createDataTableColumns, DataTable } from "@/components/data-table/data-table";
import {
  DataTableFilters,
  DataTableFilterSelect,
  FILTER_ALL,
  useUrlFilters,
  type FilterOption,
} from "@/components/data-table/data-table-filters";
import { USER_STATUS, USER_STATUS_LABELS, type UserStatus } from "../constants";
import type { UserFilters } from "../schemas";
import { StatusBadge } from "./user-badges";

export type UserRow = { id: string; fullName: string; email: string; status: UserStatus; createdAtLabel: string };

const column = createDataTableColumns<UserRow>();

// Dibuat sekali di luar komponen (wajib stabil untuk TanStack Table v9).
const COLUMNS = column.columns([
  column.accessor("fullName", {
    header: "Nama",
    sortFn: "text",
    cell: ({ row }) => (
      <div className="max-w-48 sm:max-w-none">
        <Link href={`/users/${row.original.id}`} className="font-medium after:absolute after:inset-0 hover:underline">
          {row.original.fullName}
        </Link>
        <p className="truncate text-xs text-muted-foreground">{row.original.email}</p>
      </div>
    ),
  }),
  // Hanya untuk pencarian; tampilannya sudah di kolom Nama.
  column.accessor("email", { header: "Email", enableSorting: false, meta: { className: "hidden" } }),
  column.accessor("createdAtLabel", {
    header: "Daftar",
    enableSorting: false,
    meta: { className: "whitespace-nowrap" },
  }),
  column.display({
    id: "status",
    header: "Status",
    meta: { className: "whitespace-nowrap" },
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  }),
  column.display({
    id: "open",
    header: () => <span className="sr-only">Detail</span>,
    meta: { className: "w-10" },
    cell: () => <ChevronRightIcon className="size-4 text-muted-foreground" />,
  }),
]);
const SEARCHABLE = ["fullName", "email"] as const;

const STATUS_OPTIONS: FilterOption[] = [
  { value: FILTER_ALL, label: "Semua status" },
  ...USER_STATUS.map((value) => ({ value, label: USER_STATUS_LABELS[value] })),
];

export function UsersTable({ users, filters }: { users: UserRow[]; filters: UserFilters }) {
  const { setFilters, pending } = useUrlFilters();
  return (
    <DataTable
      columns={COLUMNS}
      data={users}
      searchableColumns={SEARCHABLE}
      searchPlaceholder="Cari nama atau email"
      emptyMessage={filters.status ? "Tidak ada pengguna pada filter ini." : "Belum ada pengguna."}
      activeFilterCount={filters.status ? 1 : 0}
      pending={pending}
      renderCard={(user) => (
        <div className="relative flex items-start justify-between gap-2 rounded-2xl border bg-card p-4 hover:bg-brand-soft">
          <div className="flex min-w-0 flex-col">
            <Link href={`/users/${user.id}`} className="truncate text-sm font-medium after:absolute after:inset-0">
              {user.fullName}
            </Link>
            <span className="truncate text-xs text-muted-foreground">{user.email}</span>
            <span className="text-xs text-muted-foreground">Daftar {user.createdAtLabel}</span>
          </div>
          <StatusBadge status={user.status} />
        </div>
      )}
      filters={
        <DataTableFilters
          canReset={!!filters.status}
          pending={pending}
          onReset={() => setFilters({ status: undefined })}
        >
          <DataTableFilterSelect
            label="Status"
            value={filters.status ?? FILTER_ALL}
            options={STATUS_OPTIONS}
            onValueChange={(status) => setFilters({ status })}
          />
        </DataTableFilters>
      }
    />
  );
}
