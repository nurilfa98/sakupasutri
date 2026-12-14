// Membuat sesi login setelah identitas user TERBUKTI, apa pun caranya: password,
// password sementara, atau Google. Hanya dari Server Action / Route Handler
// (menulis cookie).

import "server-only";
import { headers } from "next/headers";
import { after } from "next/server";
import { logAudit } from "@/lib/audit";
import { createSession, ensureDeviceId, sessionExpiry } from "@/lib/auth/session";
import { sendEmail } from "@/lib/email";
import { getClientIp } from "@/lib/request";
import { describeDevice, describeLocation } from "./device-info";
import { newDeviceEmail } from "./emails";
import { openSession } from "./sessions";

export type LoginMethod = "PASSWORD" | "TEMP_PASSWORD" | "GOOGLE";

export async function startSession(
  user: { id: string; email: string; fullName: string; sessionVersion: number },
  options: { rememberMe: boolean; method: LoginMethod },
) {
  const ip = await getClientIp();
  const device = await readDevice();
  const expiresAt = sessionExpiry(options.rememberMe);
  // Setiap login = satu baris "perangkat yang sedang login" (menu Akun).
  const { sessionId, isNewDevice } = await openSession({
    userId: user.id,
    deviceId: device.id,
    deviceLabel: device.label,
    ipAddress: ip,
    location: device.location,
    expiresAt,
  });
  await logAudit({
    userId: user.id,
    action: "LOGIN_SUCCESS",
    entityName: "users",
    entityId: user.id,
    newValues: { method: options.method, device: device.label, location: device.location },
    ipAddress: ip,
  });
  await createSession(user.id, user.sessionVersion, options.rememberMe, sessionId, expiresAt);

  // Login dari perangkat yang belum dikenal → email peringatan (tidak menunda login).
  if (isNewDevice) {
    after(() =>
      sendEmail(
        newDeviceEmail({
          to: user.email,
          fullName: user.fullName,
          device: device.label,
          location: device.location,
          ip,
          when: new Date(),
        }),
      ),
    );
  }
}

// ID perangkat (cookie), label perangkat dari User-Agent, dan perkiraan kota
// dari header Vercel (kosong di localhost).
async function readDevice() {
  const requestHeaders = await headers();
  return {
    id: await ensureDeviceId(),
    label: describeDevice(requestHeaders.get("user-agent")),
    location: describeLocation(requestHeaders.get("x-vercel-ip-city"), requestHeaders.get("x-vercel-ip-country")),
  };
}
