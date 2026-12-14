// Server Action "Notifikasi di perangkat ini": mengaktifkan dan mematikan
// notifikasi HP untuk browser yang sedang dipakai. Izinnya sendiri diminta browser
// (components/push-card.tsx).

"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { verifySession } from "@/lib/auth/dal";
import { ensureDeviceId, getDeviceId } from "@/lib/auth/session";
import type { ActionResult } from "@/types/action-result";
import { pushPublicKey, removePushDevice, savePushDevice, sendWelcomePush } from "./push";
import { pushSubscriptionSchema } from "./schemas";

export async function enablePush(subscription: unknown): Promise<ActionResult> {
  const parsed = pushSubscriptionSchema.safeParse(subscription);
  if (!parsed.success) return { success: false, message: "Browser ini belum didukung untuk notifikasi." };
  const user = await verifySession();
  if (!pushPublicKey()) return { success: false, message: "Notifikasi HP belum diaktifkan di server." };

  const { endpoint, keys } = parsed.data;
  const device = await savePushDevice(user.id, await ensureDeviceId(), {
    endpoint,
    publicKey: keys.p256dh,
    authSecret: keys.auth,
  });
  after(() => sendWelcomePush(device));
  revalidatePath("/notifications");
  return { success: true, data: undefined };
}

export async function disablePush(): Promise<ActionResult> {
  const user = await verifySession();
  const deviceId = await getDeviceId();
  if (deviceId) await removePushDevice(user.id, deviceId);
  revalidatePath("/notifications");
  return { success: true, data: undefined };
}
