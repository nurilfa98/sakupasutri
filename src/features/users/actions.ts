// Server Action pengguna: profil sendiri, hapus akun sendiri, serta kelola akun
// oleh admin platform (aktif/nonaktif dan hapus permanen).
//
// Urutannya selalu: validasi → otorisasi → cek data target → simpan + audit dalam
// satu transaksi → revalidatePath → ActionResult. Setiap action mengecek
// permission sendiri karena bisa dipanggil langsung lewat POST.

"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { confirmPassword } from "@/features/auth/confirm-password";
import { maskEmail } from "@/features/auth/device-info";
import { revokeOtherSessionsOf } from "@/features/auth/sessions";
import { getHouseholdOf } from "@/features/households/access";
import { listHouseholdMembers } from "@/features/households/queries";
import { createNotification } from "@/features/notifications/service";
import { fieldError, invalid } from "@/lib/action-errors";
import { logActivity } from "@/lib/activity";
import { logAudit } from "@/lib/audit";
import { verifySession } from "@/lib/auth/dal";
import { can } from "@/lib/auth/permissions";
import { destroySession } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { logError } from "@/lib/error-log";
import { getClientIp } from "@/lib/request";
import { deleteObject } from "@/lib/storage";
import type { ActionResult } from "@/types/action-result";
import { getUserDetail } from "./queries";
import { profileSchema, userIdSchema } from "./schemas";
import { deleteAccount } from "./service";

const FORBIDDEN = { success: false, message: "Anda tidak memiliki akses." } as const;
const NOT_FOUND = { success: false, message: "Pengguna tidak ditemukan." } as const;

export async function updateOwnProfile(
  _prevState: ActionResult | undefined,
  formData: FormData,
): Promise<ActionResult> {
  const parsed = profileSchema.safeParse({ fullName: formData.get("fullName") });
  if (!parsed.success) return invalid(parsed.error);
  const actor = await verifySession();

  const { fullName } = parsed.data;
  if (fullName !== actor.fullName) {
    const ip = await getClientIp();
    await db.transaction(async (tx) => {
      await tx.update(users).set({ fullName }).where(eq(users.id, actor.id));
      await logAudit(
        {
          userId: actor.id,
          action: "USER_UPDATED",
          entityName: "users",
          entityId: actor.id,
          oldValues: { fullName: actor.fullName },
          newValues: { fullName },
          ipAddress: ip,
        },
        tx,
      );
    });
  }
  revalidatePath("/", "layout");
  return { success: true, data: undefined };
}

export async function setUserActive(userId: string, isActive: boolean): Promise<ActionResult> {
  const id = userIdSchema.safeParse(userId);
  if (!id.success || typeof isActive !== "boolean") return NOT_FOUND;
  const actor = await getUserManager();
  if (!actor) return FORBIDDEN;
  const target = await getUserDetail(id.data);
  if (!target) return NOT_FOUND;

  if (target.isActive !== isActive) {
    const ip = await getClientIp();
    await db.transaction(async (tx) => {
      await tx
        .update(users)
        // session_version naik: semua sesi yang sedang berjalan langsung berhenti.
        .set({ isActive, sessionVersion: sql`${users.sessionVersion} + 1` })
        .where(eq(users.id, target.id));
      await logAudit(
        {
          userId: actor.id,
          action: isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
          entityName: "users",
          entityId: target.id,
          oldValues: { isActive: target.isActive },
          newValues: { isActive },
          ipAddress: ip,
        },
        tx,
      );
    });
    if (!isActive) await revokeOtherSessionsOf(target.id, null, "REVOKED");
  }
  revalidatePath("/users", "layout");
  return { success: true, data: undefined };
}

// Hapus PERMANEN akun dan semua datanya. Email akun harus diketik ulang supaya
// tidak mungkin terhapus karena salah klik.
export async function deleteUser(userId: string, formData: FormData): Promise<ActionResult> {
  const id = userIdSchema.safeParse(userId);
  if (!id.success) return NOT_FOUND;
  const actor = await getUserManager();
  if (!actor) return FORBIDDEN;
  // getUserDetail tidak pernah mengembalikan akun admin platform.
  const target = await getUserDetail(id.data);
  if (!target) return NOT_FOUND;

  const typed = formData.get("email");
  if (typeof typed !== "string" || typed.trim().toLowerCase() !== target.email) {
    return fieldError("email", "Email tidak sama dengan akun ini");
  }

  const ip = await getClientIp();
  const proofKeys = await db.transaction(async (tx) => {
    const keys = await deleteAccount(tx, target);
    await logAudit(
      {
        userId: actor.id,
        action: "USER_DELETED",
        entityName: "users",
        entityId: target.id,
        // Emailnya disamarkan: data pribadinya sudah diminta hilang.
        oldValues: { email: maskEmail(target.email) },
        ipAddress: ip,
      },
      tx,
    );
    return keys;
  });

  // File tidak ikut transaksi database, jadi dihapus setelah datanya benar-benar
  // hilang. Yang gagal dicatat di Error Log supaya bisa dibersihkan manual.
  after(async () => {
    for (const key of proofKeys) {
      await deleteObject(key).catch((error) =>
        logError(error, { source: "SERVER_ACTION", path: `hapus bukti ${key}` }),
      );
    }
  });
  revalidatePath("/", "layout");
  return { success: true, data: undefined };
}

// Hapus PERMANEN akun sendiri. Berlapis supaya tidak terjadi karena salah klik
// atau HP yang tertinggal: ketik ulang email, lalu password (akun Google-saja
// tidak punya password). Pemilik yang masih punya pasangan harus mengeluarkan
// pasangannya dulu, karena seluruh isi Ruang Keluarga ikut terhapus dan itu
// termasuk aset milik pasangan.
export async function deleteOwnAccount(formData: FormData): Promise<ActionResult> {
  const actor = await verifySession();
  // Admin platform satu-satunya pengelola aplikasi; akunnya dihapus lewat server.
  if (!can(actor, "finance:use")) {
    return { success: false, message: "Akun admin platform tidak bisa dihapus dari sini." };
  }

  const typed = formData.get("email");
  if (typeof typed !== "string" || typed.trim().toLowerCase() !== actor.email) {
    return fieldError("email", "Email tidak sama dengan akun Anda");
  }
  const failure = await confirmPassword(actor, formData);
  if (failure) return failure;

  const household = await getHouseholdOf(actor);
  const members = household ? await listHouseholdMembers(household.id) : [];
  if (household?.memberRole === "OWNER" && members.length > 1) {
    return {
      success: false,
      message:
        "Keluarkan pasangan dari Ruang Keluarga dulu. Menghapus akun pemilik ikut menghapus semua data keluarga.",
    };
  }

  const ip = await getClientIp();
  const owner = members.find((member) => member.memberRole === "OWNER");
  const proofKeys = await db.transaction(async (tx) => {
    // Anggota biasa pergi, data keluarga tetap milik pemilik: beri tahu pemiliknya.
    if (household && household.memberRole !== "OWNER") {
      await logActivity(
        { householdId: household.id, userId: actor.id, action: "MEMBER_LEFT", subject: actor.fullName },
        tx,
      );
      if (owner) {
        await createNotification(
          {
            userId: owner.userId,
            kind: "SUCCESS",
            title: `${actor.fullName} menghapus akunnya`,
            body: household.name,
            href: "/account/household",
          },
          tx,
        );
      }
    }
    const keys = await deleteAccount(tx, actor);
    // Ditulis setelah deleteAccount (yang membersihkan log akun ini) dan tanpa pelaku,
    // sebab akunnya sudah tidak ada. Emailnya disamarkan.
    await logAudit(
      {
        userId: null,
        action: "USER_SELF_DELETED",
        entityName: "users",
        entityId: actor.id,
        oldValues: { email: maskEmail(actor.email) },
        ipAddress: ip,
      },
      tx,
    );
    return keys;
  });

  after(async () => {
    for (const key of proofKeys) {
      await deleteObject(key).catch((error) =>
        logError(error, { source: "SERVER_ACTION", path: `hapus bukti ${key}` }),
      );
    }
  });
  // Barisnya sudah hilang; cookie-nya dibuang sekarang. Pemanggil memuat ulang
  // halaman penuh ke /login (seperti logout).
  await destroySession();
  revalidatePath("/", "layout");
  return { success: true, data: undefined };
}

async function getUserManager() {
  const actor = await verifySession();
  return can(actor, "user:manage") ? actor : null;
}
