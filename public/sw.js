// Service worker: menampilkan notifikasi HP dan membuka halamannya saat diketuk.
// Tidak menyimpan halaman apa pun, jadi data keuangan tidak tertinggal di HP.
// Didaftarkan oleh src/features/notifications/components/push-card.tsx; isi
// kirimannya dibuat src/features/notifications/push.ts.

self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data ? event.data.json() : {};
  } catch {
    // Isi tidak terbaca: tetap tampilkan sesuatu, karena browser mewajibkannya.
  }
  event.waitUntil(
    self.registration.showNotification(message.title || "Ada kabar baru", {
      body: message.body || "",
      tag: message.tag,
      icon: "/icons/icon-192.png",
      badge: "/icons/badge-96.png",
      lang: "id",
      data: { url: message.url || "/notifications" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/notifications", self.location.origin);
  // Jendela baru, bukan mengganti halaman yang sedang terbuka: mungkin ada form
  // yang belum disimpan di sana.
  if (url.origin === self.location.origin) event.waitUntil(self.clients.openWindow(url.href));
});
