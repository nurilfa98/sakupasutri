// Bentuk PushSubscription.toJSON() dari browser.

import { z } from "zod";

// Server mengirim request ke alamat ini, jadi HANYA layanan push milik browser yang
// diterima. Tanpa daftar ini, pengguna bisa menyuruh server menghubungi alamat lain
// (SSRF), termasuk jaringan internal.
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/, // Chrome, Samsung Internet, Edge di Android
  /^jmt17\.google\.com$/, // Chrome (alamat cadangan Google)
  /^([a-z0-9-]+\.)+push\.apple\.com$/, // Safari & iPhone
  /^([a-z0-9-]+\.)+push\.services\.mozilla\.com$/, // Firefox
  /^([a-z0-9-]+\.)+notify\.windows\.com$/, // Edge di Windows
];

function isPushEndpoint(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.port === "" &&
      !url.username &&
      !url.password &&
      PUSH_HOSTS.some((host) => host.test(url.hostname))
    );
  } catch {
    return false;
  }
}

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().max(1000).refine(isPushEndpoint),
  keys: z.object({
    // Kunci publik P-256 (65 byte) dan rahasia 16 byte dalam base64url.
    p256dh: z.string().regex(/^[\w-]{87}=?$/),
    auth: z.string().regex(/^[\w-]{22}(==)?$/),
  }),
});
