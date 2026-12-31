// Server Action akun aset: simpan (tambah/ubah), tutup/buka, hapus.

"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getHouseholdActor, isReadOnly, NO_HOUSEHOLD, READ_ONLY } from "@/features/households/access";
import { fieldError, invalid } from "@/lib/action-errors";
import { diffValues, logActivity } from "@/lib/activity";
import { db, isForeignKeyViolation, isUniqueViolation } from "@/lib/db";
import { assetAccounts } from "@/lib/db/schema";
import type { ActionResult } from "@/types/action-result";
import { canManageAsset, type Ownership } from "./constants";
import { getAsset, listPlacementHolders } from "./queries";
import { assetSchema } from "./schemas";

const NOT_FOUND = { success: false, message: "Aset tidak ditemukan." } as const;

const PARTNER_ASSET = {
  success: false,
  message: "Aset ini milik pasangan Anda. Hanya pasangan yang bisa mengubahnya.",
} as const;

const HOLDS_FUNDS = {
  success: false,
  message: "Aset ini masih menyimpan dana titipan. Kosongkan dulu di halaman dana titipan, bagian Disimpan di mana.",
} as const;

// assetId kosong = tambah baru.
export async function saveAsset(_prevState: ActionResult | undefined, formData: FormData): Promise<ActionResult> {
  const parsed = assetSchema.safeParse({
    name: formData.get("name"),
    kind: formData.get("kind"),
    ownership: formData.get("ownership"),
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return invalid(parsed.error);
  const actor = await getHouseholdActor();
  if (!actor) return NO_HOUSEHOLD;
  if (isReadOnly(actor)) return READ_ONLY;

  const { user, household } = actor;
  const data = parsed.data;
  const assetId = formData.get("assetId");
  const existing = typeof assetId === "string" && assetId ? await getAsset(household.id, assetId) : null;
  if (assetId && !existing) return NOT_FOUND;
  // Suami tidak menambah atau mengubah aset istri, begitu juga sebaliknya (bersama boleh keduanya).
  if (existing && !canManageAsset(household.spouse, existing.ownership as Ownership)) return PARTNER_ASSET;
  if (!canManageAsset(household.spouse, data.ownership)) {
    return fieldError("ownership", "Pilih aset Anda sendiri atau bersama.");
  }
  // Penyimpan titipan hanya boleh milik pengelolanya atau bersama.
  if (existing && existing.ownership !== data.ownership && data.ownership !== "JOINT") {
    const holders = await listPlacementHolders(existing.id);
    if (holders.some((holder) => holder !== data.ownership)) {
      return fieldError(
        "ownership",
        "Aset ini menyimpan dana titipan pasangan. Kosongkan dulu di halaman dana titipan.",
      );
    }
  }

  try {
    await db.transaction(async (tx) => {
      const log = { householdId: household.id, userId: user.id, subject: data.name };
      if (!existing) {
        await tx
          .insert(assetAccounts)
          .values({ ...data, householdId: household.id, createdBy: user.id, updatedBy: user.id });
        await logActivity({ ...log, action: "ASSET_CREATED", newValues: data }, tx);
        return;
      }
      const { oldValues, newValues, changed } = diffValues(existing, data);
      if (!changed) return;
      await tx
        .update(assetAccounts)
        .set({ ...data, updatedBy: user.id })
        .where(eq(assetAccounts.id, existing.id));
      await logActivity({ ...log, action: "ASSET_UPDATED", oldValues, newValues }, tx);
    });
  } catch (error) {
    if (isUniqueViolation(error)) return fieldError("name", "Nama ini sudah dipakai untuk pemilik yang sama");
    throw error;
  }
  revalidatePath("/", "layout");
  return { success: true, data: undefined };
}

// Menutup akun: tidak ditanyakan lagi saat mencatat saldo, riwayatnya tetap ada.
export async function setAssetActive(assetId: string, isActive: boolean): Promise<ActionResult> {
  const actor = await getHouseholdActor();
  if (!actor) return NO_HOUSEHOLD;
  if (isReadOnly(actor)) return READ_ONLY;
  const { user, household } = actor;
  const asset = await getAsset(household.id, String(assetId).slice(0, 36));
  if (!asset || typeof isActive !== "boolean") return NOT_FOUND;
  if (!canManageAsset(household.spouse, asset.ownership as Ownership)) return PARTNER_ASSET;
  if (!isActive && (await listPlacementHolders(asset.id)).length > 0) return HOLDS_FUNDS;

  if (asset.isActive !== isActive) {
    await db.transaction(async (tx) => {
      await tx.update(assetAccounts).set({ isActive, updatedBy: user.id }).where(eq(assetAccounts.id, asset.id));
      await logActivity(
        {
          householdId: household.id,
          userId: user.id,
          action: isActive ? "ASSET_REOPENED" : "ASSET_CLOSED",
          subject: asset.name,
        },
        tx,
      );
    });
  }
  revalidatePath("/", "layout");
  return { success: true, data: undefined };
}

// Akun yang sudah punya saldo ditolak database (foreign key RESTRICT).
export async function deleteAsset(assetId: string): Promise<ActionResult> {
  const actor = await getHouseholdActor();
  if (!actor) return NO_HOUSEHOLD;
  if (isReadOnly(actor)) return READ_ONLY;
  const { user, household } = actor;
  const asset = await getAsset(household.id, String(assetId).slice(0, 36));
  if (!asset) return NOT_FOUND;
  if (!canManageAsset(household.spouse, asset.ownership as Ownership)) return PARTNER_ASSET;
  if ((await listPlacementHolders(asset.id)).length > 0) return HOLDS_FUNDS;

  try {
    await db.transaction(async (tx) => {
      await tx
        .delete(assetAccounts)
        .where(and(eq(assetAccounts.id, asset.id), eq(assetAccounts.householdId, household.id)));
      await logActivity(
        { householdId: household.id, userId: user.id, action: "ASSET_DELETED", subject: asset.name },
        tx,
      );
    });
  } catch (error) {
    if (isForeignKeyViolation(error)) {
      return { success: false, message: "Aset ini sudah punya catatan saldo, jadi hanya bisa ditutup." };
    }
    throw error;
  }
  revalidatePath("/", "layout");
  return { success: true, data: undefined };
}
