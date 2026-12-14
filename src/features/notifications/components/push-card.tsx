// Kartu "Notifikasi di perangkat ini" di halaman /notifications. Berlaku per
// perangkat: izin diberikan browser, lalu alamat kirimnya disimpan server.
//
//   belum didukung (iPhone di Safari) → petunjuk memasang aplikasi dulu
//   izin pernah ditolak               → petunjuk membuka blokir
//   selain itu                        → tombol Aktifkan / Matikan

"use client";

import { BellRingIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { ActionRow } from "@/components/action-row";
import { Button } from "@/components/ui/button";
import { InstallAppButton } from "@/features/pwa/components/install-app-button";
import { useInstallApp } from "@/features/pwa/hooks/use-install-app";
import { notify } from "@/lib/notify";
import { disablePush, enablePush } from "../push-actions";

// Pendaftaran pertama ke layanan push milik browser kadang butuh puluhan detik, dan
// tanpa koneksi yang baik bisa tidak pernah menjawab.
const SUBSCRIBE_TIMEOUT_MS = 60_000;

type Status = "loading" | "unsupported" | "blocked" | "off" | "on";

export function PushCard({ publicKey, isSaved }: { publicKey: string; isSaved: boolean }) {
  const router = useRouter();
  const { mode } = useInstallApp();
  const [status, setStatus] = useState<Status>("loading");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let active = true;
    void readStatus(isSaved).then((next) => {
      if (active) setStatus(next);
    });
    return () => {
      active = false;
    };
  }, [isSaved]);

  function enable() {
    startTransition(async () => {
      try {
        // Harus langsung di dalam klik, kalau tidak browser menolaknya.
        if ((await Notification.requestPermission()) !== "granted") {
          setStatus(await readStatus(false));
          return;
        }
        const subscription = await withTimeout(subscribe(publicKey));
        const result = await enablePush(subscription.toJSON());
        if (!result.success) {
          await subscription.unsubscribe();
          notify.error(result.message);
          return;
        }
        setStatus("on");
        router.refresh();
      } catch {
        notify.error("Notifikasi gagal diaktifkan. Periksa koneksi, lalu coba lagi.");
      }
    });
  }

  function disable() {
    startTransition(async () => {
      try {
        // Server lebih dulu: setelah ini tidak ada kiriman lagi, apa pun yang terjadi di browser.
        const result = await disablePush();
        if (!result.success) {
          notify.error(result.message);
          return;
        }
        await (await currentSubscription())?.unsubscribe().catch(() => false);
        setStatus("off");
        router.refresh();
      } catch {
        notify.error("Notifikasi gagal dimatikan. Coba lagi.");
      }
    });
  }

  return (
    <section className="flex gap-3 rounded-2xl border bg-card p-4">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
        <BellRingIcon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <ActionRow title="Notifikasi di perangkat ini" description={describe(status, mode === "ios")}>
          {status === "unsupported" && mode === "ios" && <InstallAppButton />}
          {status === "off" && (
            <Button className="max-sm:h-11 max-sm:w-full" disabled={pending} onClick={enable}>
              {pending ? "Mengaktifkan..." : "Aktifkan"}
            </Button>
          )}
          {status === "on" && (
            <Button variant="outline" className="max-sm:h-11 max-sm:w-full" disabled={pending} onClick={disable}>
              {pending ? "Mematikan..." : "Matikan"}
            </Button>
          )}
        </ActionRow>
      </div>
    </section>
  );
}

function describe(status: Status, isIos: boolean) {
  switch (status) {
    case "unsupported":
      return isIos
        ? "Di iPhone, pasang dulu aplikasi ini ke layar utama, lalu buka dari ikonnya dan aktifkan notifikasi di sana."
        : "Browser ini tidak mendukung notifikasi. Coba buka lewat Chrome.";
    case "blocked":
      return "Notifikasi diblokir. Buka setelan situs ini di browser, izinkan Notifikasi, lalu muat ulang halaman.";
    case "on":
      return "Aktif. Kabar baru muncul di layar walau aplikasi tertutup.";
    default:
      return "Dapatkan kabar baru di layar walau aplikasi tertutup. Nominal uang tidak pernah ditampilkan.";
  }
}

async function readStatus(isSaved: boolean): Promise<Status> {
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "denied") return "blocked";
  // Aktif hanya bila browser DAN server sama-sama mencatatnya.
  return isSaved && (await currentSubscription()) ? "on" : "off";
}

async function currentSubscription() {
  const registration = await navigator.serviceWorker.getRegistration("/").catch(() => undefined);
  return (await registration?.pushManager.getSubscription().catch(() => null)) ?? null;
}

function withTimeout<T>(task: Promise<T>): Promise<T> {
  return Promise.race([
    task,
    new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error("Layanan push tidak menjawab")), SUBSCRIBE_TIMEOUT_MS);
    }),
  ]);
}

async function subscribe(publicKey: string) {
  await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  const registration = await navigator.serviceWorker.ready;
  // Langganan lama bisa memakai kunci server yang sudah diganti, jadi dibuat ulang.
  await (await registration.pushManager.getSubscription())?.unsubscribe();
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey });
}
