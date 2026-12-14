// Halaman /notifications/<id>: dibuka saat notifikasi HP diketuk. Menandai kabarnya
// sudah dibaca, lalu langsung menuju halaman tujuannya. Bila belum login, proxy.ts
// mengantar ke /login dan kembali ke sini sesudahnya.
//
// Sengaja halaman, bukan route.ts: pengalihan sesudah login hanya bisa menuju halaman.

import { redirect } from "next/navigation";
import { after } from "next/server";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeletons";
import { getNotificationHref } from "@/features/notifications/queries";
import { markRead } from "@/features/notifications/service";
import { verifySession } from "@/lib/auth/dal";

export default function OpenNotificationPage({ params }: PageProps<"/notifications/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      {params.then(({ id }) => (
        <OpenNotification id={id.slice(0, 36)} />
      ))}
    </Suspense>
  );
}

async function OpenNotification({ id }: { id: string }): Promise<null> {
  const user = await verifySession();
  const href = await getNotificationHref(user.id, id);
  if (href) after(() => markRead(user.id, id));
  redirect(href ?? "/notifications");
}
