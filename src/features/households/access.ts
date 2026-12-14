// SATU-SATUNYA tempat yang memutuskan siapa boleh membuka data keuangan.
//
// - Anggota Ruang Keluarga (suami/istri) → semua data di Ruang Keluarganya.
// - Pengamat dana titipan (keluarga besar) → HANYA dana titipan yang dibagikan
//   kepadanya, dan hanya membaca.
// - Admin platform → tidak ada sama sekali (permission "finance:use").
//
// Aset dan saldo hanya bisa diambil memakai householdId dari requireHousehold() /
// getHouseholdActor(). Pengamat tidak pernah punya householdId, jadi tidak ada
// jalan baginya menuju data aset, walau alamat halamannya diketik manual.
//
// Aturan pakai:
// - Halaman aset/beranda    : await requireHousehold()
// - Halaman kelola titipan  : await requireFundManager(fundId)
// - Halaman pantau titipan  : await requireFundReader(fundId)
// - Server Action           : getHouseholdActor() / getManagedFund(), lalu
//   `if (isReadOnly(actor)) return READ_ONLY;` untuk setiap perubahan data
// - Halaman yang isinya form: redirectIfReadOnly(household)

import "server-only";
import { and, eq, max, sql } from "drizzle-orm";
import { io } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { planOf, type Plan } from "@/features/subscriptions/period";
import { verifySession, type CurrentUser } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { zonedDateString } from "@/lib/dates";
import { db } from "@/lib/db";
import { entrustedFunds, fundViewers, householdMembers, households, subscriptions } from "@/lib/db/schema";
import type { MemberRole, Spouse } from "./constants";

export type Household = { id: string; name: string; memberRole: MemberRole; spouse: Spouse; plan: Plan };
export type HouseholdActor = { user: CurrentUser; household: Household };

// cache() = satu query per request walau dipanggil layout, halaman, dan komponen.
const findHouseholdOf = cache(async (userId: string): Promise<Household | null> => {
  await io();
  const [row] = await db
    .select({
      id: households.id,
      name: households.name,
      memberRole: householdMembers.memberRole,
      spouse: householdMembers.spouse,
      trialEndsOn: households.trialEndsOn,
      subscribedUntil: max(subscriptions.endsOn),
    })
    .from(householdMembers)
    .innerJoin(households, eq(households.id, householdMembers.householdId))
    .leftJoin(subscriptions, eq(subscriptions.householdId, households.id))
    .where(eq(householdMembers.userId, userId))
    .groupBy(households.id, householdMembers.id)
    .limit(1);
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    memberRole: row.memberRole as MemberRole,
    spouse: row.spouse as Spouse,
    plan: planOf(row.trialEndsOn, row.subscribedUntil, zonedDateString(new Date())),
  };
});

export async function getHouseholdOf(user: CurrentUser) {
  return can(user, "finance:use") ? findHouseholdOf(user.id) : null;
}

export async function requireHousehold(): Promise<HouseholdActor> {
  const user = await verifySession();
  const household = await getHouseholdOf(user);
  // Beranda menampilkan langkah awal bila belum punya Ruang Keluarga.
  if (!household) redirect("/");
  return { user, household };
}

// Untuk Server Action: null = bukan anggota Ruang Keluarga mana pun.
export async function getHouseholdActor(): Promise<HouseholdActor | null> {
  const user = await verifySession();
  const household = await getHouseholdOf(user);
  return household ? { user, household } : null;
}

// Penolakan untuk action yang memberi akses baru (membuat Ruang Keluarga, menerima undangan).
export const ADMIN_HAS_NO_FINANCE = {
  success: false,
  message: "Akun admin hanya untuk mengelola aplikasi. Pakai akun lain untuk mencatat keuangan.",
} as const;

export const NO_HOUSEHOLD = { success: false, message: "Anda belum punya Ruang Keluarga." } as const;

// Masa coba atau langganan habis: data hanya bisa dilihat dan diunduh. Yang tetap
// boleh: mencabut akses (pengamat, undangan, pasangan) dan meminta perpanjangan.
export const isReadOnly = ({ household }: { household: Household }) => household.plan.isReadOnly;

export const READ_ONLY = {
  success: false,
  message: "Masa aktif sudah habis. Data hanya bisa dilihat dan diunduh sampai langganan diperpanjang.",
} as const;

// Untuk halaman yang seluruh isinya form.
export function redirectIfReadOnly(household: Household) {
  if (household.plan.isReadOnly) redirect("/account/subscription");
}

export type Fund = { id: string; name: string; description: string | null; holder: Spouse; householdId: string };

const fundColumns = {
  id: entrustedFunds.id,
  name: entrustedFunds.name,
  description: entrustedFunds.description,
  // Kolomnya dijaga CHECK constraint, jadi isinya pasti salah satu Spouse.
  holder: sql<Spouse>`${entrustedFunds.holder}`,
  householdId: entrustedFunds.householdId,
};

async function findFundOf(household: Household, fundId: string): Promise<Fund | null> {
  await io();
  const [fund] = await db
    .select(fundColumns)
    .from(entrustedFunds)
    .where(and(eq(entrustedFunds.id, fundId), eq(entrustedFunds.householdId, household.id)))
    .limit(1);
  return fund ?? null;
}

// Pengelola = suami atau istri dari Ruang Keluarga pemilik dana.
export async function requireFundManager(fundId: string): Promise<HouseholdActor & { fund: Fund }> {
  const actor = await requireHousehold();
  const fund = await findFundOf(actor.household, fundId);
  if (!fund) notFound();
  return { ...actor, fund };
}

export async function getManagedFund(fundId: unknown): Promise<(HouseholdActor & { fund: Fund }) | null> {
  const actor = await getHouseholdActor();
  if (!actor || typeof fundId !== "string" || fundId.length > 36) return null;
  const fund = await findFundOf(actor.household, fundId);
  return fund ? { ...actor, fund } : null;
}

export const NOT_MANAGER = { success: false, message: "Dana titipan tidak ditemukan." } as const;

// Dana yang dibagikan kepada user sebagai pengamat.
export async function listWatchedFunds(user: CurrentUser): Promise<Fund[]> {
  if (!can(user, "finance:use")) return [];
  await io();
  return db
    .select(fundColumns)
    .from(fundViewers)
    .innerJoin(entrustedFunds, eq(entrustedFunds.id, fundViewers.entrustedFundId))
    .where(eq(fundViewers.userId, user.id))
    .orderBy(entrustedFunds.name);
}

// Boleh membaca dana ini? Pengamat, atau pengelolanya sendiri (untuk pratinjau).
export async function getReadableFund(user: CurrentUser, fundId: string): Promise<Fund | null> {
  const watched = (await listWatchedFunds(user)).find((fund) => fund.id === fundId);
  if (watched) return watched;
  const household = await getHouseholdOf(user);
  return household ? findFundOf(household, fundId) : null;
}

export async function requireFundReader(fundId: string): Promise<{ user: CurrentUser; fund: Fund }> {
  const user = await verifySession();
  const fund = await getReadableFund(user, fundId);
  if (!fund) notFound();
  return { user, fund };
}
