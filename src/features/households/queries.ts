// Query Ruang Keluarga. Pemanggil wajib memakai householdId dari access.ts.

import "server-only";
import { asc, eq } from "drizzle-orm";
import { io } from "next/cache";
import { db } from "@/lib/db";
import { householdMembers, users } from "@/lib/db/schema";
import type { MemberRole, Spouse } from "./constants";

export type HouseholdMember = {
  userId: string;
  fullName: string;
  email: string;
  memberRole: MemberRole;
  spouse: Spouse;
};

export async function listHouseholdMembers(householdId: string): Promise<HouseholdMember[]> {
  await io();
  const rows = await db
    .select({
      userId: users.id,
      fullName: users.fullName,
      email: users.email,
      memberRole: householdMembers.memberRole,
      spouse: householdMembers.spouse,
    })
    .from(householdMembers)
    .innerJoin(users, eq(users.id, householdMembers.userId))
    .where(eq(householdMembers.householdId, householdId))
    .orderBy(asc(householdMembers.createdAt));
  return rows.map((row) => ({ ...row, memberRole: row.memberRole as MemberRole, spouse: row.spouse as Spouse }));
}
