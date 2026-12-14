// Query database untuk halaman Pengguna (admin platform) dan profil sendiri.
//
// Pemanggil WAJIB sudah mengecek permission (requirePermission("user:view"))
// sebelum memakai listUsers/getUserDetail. Admin platform hanya melihat data
// AKUN; isi keuangan pengguna tidak pernah diambil di sini.
//
// `await io()` menandai operasi I/O sehingga query tidak ikut berjalan saat
// prerender (postgres.js memanggil Math.random() ketika membuka koneksi).
// Referensi: node_modules/next/dist/docs/01-app/03-api-reference/04-functions/io.md

import "server-only";
import { and, count, desc, eq, gte, isNotNull, isNull, ne, not } from "drizzle-orm";
import { io } from "next/cache";
import { db } from "@/lib/db";
import { fundViewers, householdMembers, users } from "@/lib/db/schema";
import type { UserStatus } from "./constants";
import type { UserFilters } from "./schemas";

export type UserListItem = {
  id: string;
  fullName: string;
  email: string;
  isActive: boolean;
  emailVerifiedAt: Date | null;
  createdAt: Date;
};

const listColumns = {
  id: users.id,
  fullName: users.fullName,
  email: users.email,
  isActive: users.isActive,
  emailVerifiedAt: users.emailVerifiedAt,
  createdAt: users.createdAt,
};

// Akun admin platform sendiri tidak ikut daftar maupun detail.
const hideSuperadmin = ne(users.role, "SUPERADMIN");

export async function listUsers(filters: UserFilters): Promise<UserListItem[]> {
  await io();
  return db
    .select(listColumns)
    .from(users)
    .where(and(hideSuperadmin, filters.status ? statusCondition(filters.status) : undefined))
    .orderBy(desc(users.createdAt));
}

const RECENT_DAYS = 7;

// Untuk beranda admin platform.
export async function summarizeUsers(latestLimit: number) {
  await io();
  const since = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000);
  const [total, recent, latest] = await Promise.all([
    db.$count(users, hideSuperadmin),
    db.$count(users, and(hideSuperadmin, gte(users.createdAt, since))),
    db.select(listColumns).from(users).where(hideSuperadmin).orderBy(desc(users.createdAt)).limit(latestLimit),
  ]);
  return { total, recent, latest };
}

export type UserDetail = UserListItem & {
  hasPassword: boolean;
  hasGoogle: boolean;
  // Dampak bila akun dihapus, tanpa membuka isi datanya.
  household: { memberRole: string; memberCount: number } | null;
  watchedFundCount: number;
};

export async function getUserDetail(id: string): Promise<UserDetail | null> {
  await io();
  const [row] = await db
    .select({ ...listColumns, passwordHash: users.passwordHash, googleSubject: users.googleSubject })
    .from(users)
    .where(and(eq(users.id, id), hideSuperadmin))
    .limit(1);
  if (!row) return null;

  const [[membership], [watched]] = await Promise.all([
    db
      .select({ householdId: householdMembers.householdId, memberRole: householdMembers.memberRole })
      .from(householdMembers)
      .where(eq(householdMembers.userId, id)),
    db.select({ total: count() }).from(fundViewers).where(eq(fundViewers.userId, id)),
  ]);
  const { passwordHash, googleSubject, ...user } = row;
  return {
    ...user,
    hasPassword: !!passwordHash,
    hasGoogle: !!googleSubject,
    household: membership
      ? {
          memberRole: membership.memberRole,
          memberCount: await db.$count(householdMembers, eq(householdMembers.householdId, membership.householdId)),
        }
      : null,
    watchedFundCount: watched.total,
  };
}

// Akun milik sendiri (halaman Akun). Boleh juga untuk admin platform.
export type OwnAccount = { id: string; fullName: string; email: string; hasPassword: boolean; hasGoogle: boolean };

export async function getOwnAccount(userId: string): Promise<OwnAccount | null> {
  await io();
  const [row] = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
      passwordHash: users.passwordHash,
      googleSubject: users.googleSubject,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  if (!row) return null;
  const { passwordHash, googleSubject, ...account } = row;
  return { ...account, hasPassword: !!passwordHash, hasGoogle: !!googleSubject };
}

// Sama dengan urutan userStatus() di components/user-badges.tsx.
function statusCondition(status: UserStatus) {
  switch (status) {
    case "INACTIVE":
      return not(users.isActive);
    case "UNVERIFIED":
      return and(users.isActive, isNull(users.emailVerifiedAt));
    case "ACTIVE":
      return and(users.isActive, isNotNull(users.emailVerifiedAt));
  }
}
