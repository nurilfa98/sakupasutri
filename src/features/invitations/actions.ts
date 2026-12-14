// Server Action undangan:
// - pasangan   : menjadi anggota Ruang Keluarga (melihat semuanya)
// - pengamat   : keluarga besar, hanya melihat satu dana titipan
//
// Tautannya sekali pakai, berlaku 7 hari, dan hanya hash-nya yang disimpan. Yang
// menerima tetap wajib login, sehingga setiap pembaca punya nama.

"use server";

import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import {
  ADMIN_HAS_NO_FINANCE,
  getHouseholdActor,
  getManagedFund,
  isReadOnly,
  NO_HOUSEHOLD,
  NOT_MANAGER,
  READ_ONLY,
} from "@/features/households/access";
import { otherSpouse, type Spouse } from "@/features/households/constants";
import { listHouseholdMembers } from "@/features/households/queries";
import { deleteHouseholdTree, isHouseholdEmpty } from "@/features/households/service";
import { createNotification } from "@/features/notifications/service";
import { invalid } from "@/lib/action-errors";
import { logActivity } from "@/lib/activity";
import { verifySession } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { db, isUniqueViolation } from "@/lib/db";
import { entrustedFunds, fundViewers, householdMembers, households, invitations, users } from "@/lib/db/schema";
import { sendEmail } from "@/lib/email";
import { appUrl } from "@/lib/email-layout";
import { createToken, hashToken } from "@/lib/tokens";
import type { ActionResult } from "@/types/action-result";
import { invitationEmail } from "./emails";
import { createInvitationSchema, invitationTokenSchema } from "./schemas";

const LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_PENDING_PER_FUND = 30;

export type InvitationLink = { url: string; inviteeName: string; emailed: boolean };

// fundId kosong = undangan pasangan.
export async function createInvitation(
  _prevState: ActionResult<InvitationLink> | undefined,
  formData: FormData,
): Promise<ActionResult<InvitationLink>> {
  const parsed = createInvitationSchema.safeParse({
    inviteeName: formData.get("inviteeName"),
    email: formData.get("email") ?? "",
  });
  if (!parsed.success) return invalid(parsed.error);

  const fundId = formData.get("fundId");
  const managed = fundId ? await getManagedFund(fundId) : null;
  if (fundId && !managed) return NOT_MANAGER;
  const actor = managed ?? (await getHouseholdActor());
  if (!actor) return NO_HOUSEHOLD;
  if (isReadOnly(actor)) return READ_ONLY;

  const { user, household } = actor;
  const fund = managed?.fund ?? null;
  const { inviteeName, email } = parsed.data;

  if (!fund && (await listHouseholdMembers(household.id)).length >= 2) {
    return { success: false, message: "Ruang Keluarga sudah berisi suami dan istri." };
  }
  if (fund && (await db.$count(invitations, pendingOf(household.id, fund.id))) >= MAX_PENDING_PER_FUND) {
    return { success: false, message: "Terlalu banyak undangan yang belum diterima. Batalkan sebagian dulu." };
  }

  const { token, tokenHash } = createToken();
  await db.transaction(async (tx) => {
    // Hanya ada satu pasangan, jadi undangan pasangan yang lama dimatikan.
    if (!fund) await tx.delete(invitations).where(pendingOf(household.id, null));
    await tx.insert(invitations).values({
      householdId: household.id,
      entrustedFundId: fund?.id ?? null,
      inviteeName,
      tokenHash,
      expiresAt: new Date(Date.now() + LIFETIME_MS),
      createdBy: user.id,
    });
    await logActivity(
      {
        householdId: household.id,
        entrustedFundId: fund?.id,
        userId: user.id,
        action: fund ? "VIEWER_INVITED" : "MEMBER_INVITED",
        subject: inviteeName,
      },
      tx,
    );
  });

  const url = appUrl(`/invite/${token}`);
  if (email) {
    after(() =>
      sendEmail(
        invitationEmail({
          to: email,
          inviteeName,
          inviterName: user.fullName,
          fundName: fund?.name ?? null,
          householdName: household.name,
          url,
        }),
      ),
    );
  }
  revalidateFamily(fund?.id);
  return { success: true, data: { url, inviteeName, emailed: !!email } };
}

export async function cancelInvitation(invitationId: string): Promise<ActionResult> {
  const actor = await getHouseholdActor();
  if (!actor) return NO_HOUSEHOLD;
  const [row] = await db
    .delete(invitations)
    .where(
      and(
        eq(invitations.id, String(invitationId).slice(0, 36)),
        eq(invitations.householdId, actor.household.id),
        isNull(invitations.acceptedAt),
      ),
    )
    .returning({ fundId: invitations.entrustedFundId });
  if (!row) return { success: false, message: "Undangan sudah diterima atau dibatalkan." };
  revalidateFamily(row.fundId);
  return { success: true, data: undefined };
}

// Mencabut akses satu pengamat. Orangnya tetap punya akun, tetapi dana ini hilang
// dari layarnya.
export async function removeViewer(fundId: string, viewerId: string): Promise<ActionResult> {
  const managed = await getManagedFund(fundId);
  if (!managed) return NOT_MANAGER;
  const { user, household, fund } = managed;

  const removed = await db.transaction(async (tx) => {
    const [row] = await tx
      .delete(fundViewers)
      .where(and(eq(fundViewers.id, String(viewerId).slice(0, 36)), eq(fundViewers.entrustedFundId, fund.id)))
      .returning({ userId: fundViewers.userId });
    if (!row) return false;
    const [viewer] = await tx.select({ fullName: users.fullName }).from(users).where(eq(users.id, row.userId));
    await logActivity(
      {
        householdId: household.id,
        entrustedFundId: fund.id,
        userId: user.id,
        action: "VIEWER_REMOVED",
        subject: viewer?.fullName ?? "Pengamat",
      },
      tx,
    );
    return true;
  });
  if (!removed) return { success: false, message: "Pengamat tidak ditemukan." };
  revalidateFamily(fund.id);
  return { success: true, data: undefined };
}

// Dipanggil dari tombol "Terima undangan" di /invite/[token].
export async function acceptInvitation(
  _prevState: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const token = invitationTokenSchema.safeParse(formData.get("token"));
  if (!token.success) return refuse("Undangan sudah dipakai, dibatalkan, atau kedaluwarsa.");
  const user = await verifySession();
  if (!can(user, "finance:use")) return ADMIN_HAS_NO_FINANCE;

  type Outcome = { failure: string } | { href: string };
  let outcome: Outcome;
  try {
    outcome = await db.transaction(async (tx): Promise<Outcome> => {
      const [invitation] = await tx
        .select()
        .from(invitations)
        .where(eq(invitations.tokenHash, hashToken(token.data)))
        .for("update");
      if (!invitation || invitation.acceptedAt || invitation.expiresAt.getTime() < Date.now()) {
        return { failure: "Undangan sudah dipakai, dibatalkan, atau kedaluwarsa." };
      }

      const [membership] = await tx
        .select({ householdId: householdMembers.householdId })
        .from(householdMembers)
        .where(eq(householdMembers.userId, user.id));
      if (membership?.householdId === invitation.householdId) {
        return { failure: "Anda sudah menjadi anggota Ruang Keluarga ini." };
      }

      let targetName: string | undefined;
      if (invitation.entrustedFundId) {
        await tx
          .insert(fundViewers)
          .values({ entrustedFundId: invitation.entrustedFundId, userId: user.id, createdBy: invitation.createdBy })
          .onConflictDoNothing();
        [{ name: targetName }] = await tx
          .select({ name: entrustedFunds.name })
          .from(entrustedFunds)
          .where(eq(entrustedFunds.id, invitation.entrustedFundId));
      } else {
        if (membership) {
          if (!(await isHouseholdEmpty(tx, membership.householdId))) {
            return {
              failure: "Akun ini sudah punya Ruang Keluarga yang berisi data. Terima undangan dengan akun lain.",
            };
          }
          await deleteHouseholdTree(tx, membership.householdId);
        }
        const [owner] = await tx
          .select({ spouse: householdMembers.spouse, name: households.name })
          .from(householdMembers)
          .innerJoin(households, eq(households.id, householdMembers.householdId))
          .where(
            and(eq(householdMembers.householdId, invitation.householdId), eq(householdMembers.memberRole, "OWNER")),
          );
        targetName = owner.name;
        await tx.insert(householdMembers).values({
          householdId: invitation.householdId,
          userId: user.id,
          memberRole: "MEMBER",
          spouse: otherSpouse(owner.spouse as Spouse),
        });
      }

      await tx
        .update(invitations)
        .set({ acceptedAt: new Date(), acceptedBy: user.id })
        .where(eq(invitations.id, invitation.id));
      await logActivity(
        {
          householdId: invitation.householdId,
          entrustedFundId: invitation.entrustedFundId,
          userId: user.id,
          action: invitation.entrustedFundId ? "VIEWER_JOINED" : "MEMBER_JOINED",
          subject: user.fullName,
        },
        tx,
      );
      if (invitation.createdBy) {
        await createNotification(
          {
            userId: invitation.createdBy,
            kind: "SUCCESS",
            title: `${user.fullName} menerima undangan Anda`,
            body: targetName,
            href: invitation.entrustedFundId ? `/funds/${invitation.entrustedFundId}/family` : "/account/household",
          },
          tx,
        );
      }
      return { href: invitation.entrustedFundId ? `/shared/${invitation.entrustedFundId}` : "/" };
    });
  } catch (error) {
    if (isUniqueViolation(error)) return refuse("Ruang Keluarga itu sudah berisi suami dan istri.");
    throw error;
  }

  if ("failure" in outcome) return refuse(outcome.failure);
  revalidatePath("/", "layout");
  redirect(outcome.href);
}

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

function refuse(message: string) {
  return { success: false as const, message };
}

function pendingOf(householdId: string, fundId: string | null) {
  return and(
    eq(invitations.householdId, householdId),
    fundId ? eq(invitations.entrustedFundId, fundId) : isNull(invitations.entrustedFundId),
    isNull(invitations.acceptedAt),
  );
}

function revalidateFamily(fundId: string | null | undefined) {
  revalidatePath(fundId ? `/funds/${fundId}` : "/account/household", "layout");
}
