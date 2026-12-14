// Query undangan dan pengamat dana titipan.

import "server-only";
import { and, asc, eq, gt, isNull } from "drizzle-orm";
import { io } from "next/cache";
import { db } from "@/lib/db";
import { entrustedFunds, fundViewers, households, invitations, users } from "@/lib/db/schema";
import { hashToken } from "@/lib/tokens";
import { invitationTokenSchema } from "./schemas";

export type InvitationPreview = {
  inviteeName: string;
  inviterName: string;
  householdName: string;
  fundName: string | null; // null = undangan pasangan ke Ruang Keluarga
  status: "OPEN" | "EXPIRED" | "USED";
};

// Ditampilkan kepada siapa pun yang memegang tautannya (belum tentu login), jadi
// isinya hanya nama, tanpa angka apa pun.
export async function getInvitationPreview(token: string): Promise<InvitationPreview | null> {
  await io();
  if (!invitationTokenSchema.safeParse(token).success) return null;
  const [row] = await db
    .select({
      inviteeName: invitations.inviteeName,
      inviterName: users.fullName,
      householdName: households.name,
      fundName: entrustedFunds.name,
      expiresAt: invitations.expiresAt,
      acceptedAt: invitations.acceptedAt,
    })
    .from(invitations)
    .innerJoin(households, eq(households.id, invitations.householdId))
    .leftJoin(entrustedFunds, eq(entrustedFunds.id, invitations.entrustedFundId))
    .leftJoin(users, eq(users.id, invitations.createdBy))
    .where(eq(invitations.tokenHash, hashToken(token)))
    .limit(1);
  if (!row) return null;
  return {
    inviteeName: row.inviteeName,
    inviterName: row.inviterName ?? row.householdName,
    householdName: row.householdName,
    fundName: row.fundName,
    status: row.acceptedAt ? "USED" : row.expiresAt.getTime() < Date.now() ? "EXPIRED" : "OPEN",
  };
}

export type PendingInvitation = { id: string; inviteeName: string; expiresAt: Date };

// Undangan yang belum diterima dan belum kedaluwarsa. fundId null = undangan pasangan.
export async function listPendingInvitations(householdId: string, fundId: string | null): Promise<PendingInvitation[]> {
  await io();
  return db
    .select({ id: invitations.id, inviteeName: invitations.inviteeName, expiresAt: invitations.expiresAt })
    .from(invitations)
    .where(
      and(
        eq(invitations.householdId, householdId),
        fundId ? eq(invitations.entrustedFundId, fundId) : isNull(invitations.entrustedFundId),
        isNull(invitations.acceptedAt),
        gt(invitations.expiresAt, new Date()),
      ),
    )
    .orderBy(asc(invitations.createdAt));
}

export type FundViewer = { id: string; fullName: string; email: string; createdAt: Date; lastSeenAt: Date | null };

export async function listFundViewers(fundId: string): Promise<FundViewer[]> {
  await io();
  return db
    .select({
      id: fundViewers.id,
      fullName: users.fullName,
      email: users.email,
      createdAt: fundViewers.createdAt,
      lastSeenAt: fundViewers.lastSeenAt,
    })
    .from(fundViewers)
    .innerJoin(users, eq(users.id, fundViewers.userId))
    .where(eq(fundViewers.entrustedFundId, fundId))
    .orderBy(asc(users.fullName));
}
