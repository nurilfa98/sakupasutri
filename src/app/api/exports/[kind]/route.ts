// GET /api/exports/<assets|funds>: unduh data Ruang Keluarga sendiri sebagai Excel.
//
// Hanya untuk suami & istri, termasuk setelah masa aktif habis. Keluarga besar
// tidak punya Ruang Keluarga di sini, jadi selalu menerima 404.

import { getHouseholdOf } from "@/features/households/access";
import { exportAssets, exportFunds } from "@/features/subscriptions/exports";
import { getCurrentUser } from "@/lib/auth/dal";
import { zonedDateString } from "@/lib/dates";
import { toExcel } from "@/lib/excel";

const EXPORTS = {
  assets: { name: "aset-saldo", read: exportAssets },
  funds: { name: "dana-titipan", read: exportFunds },
} as const;

export async function GET(_request: Request, { params }: RouteContext<"/api/exports/[kind]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Silakan masuk dulu.", { status: 401 });

  const { kind } = await params;
  const file = kind === "assets" || kind === "funds" ? EXPORTS[kind] : null;
  const household = await getHouseholdOf(user);
  if (!file || !household) return new Response("Data tidak ditemukan.", { status: 404 });

  const workbook = await toExcel(await file.read(household));
  return new Response(new Uint8Array(workbook), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${file.name}-${zonedDateString(new Date())}.xlsx"`,
    },
  });
}
