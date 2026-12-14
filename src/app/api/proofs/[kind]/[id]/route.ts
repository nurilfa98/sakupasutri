// GET /api/proofs/<transaction|loan|repayment>/<id>: membuka foto/PDF bukti.
//
// File tersimpan privat. Hak baca dicek dulu (pengelola atau pengamat dana itu);
// yang tidak berhak menerima 404, sama seperti data yang tidak ada.

import { findProof, PROOF_KINDS } from "@/features/funds/queries";
import { getReadableFund } from "@/features/households/access";
import { getCurrentUser } from "@/lib/auth/dal";
import { getPresignedUrl, readLocalObject } from "@/lib/storage";

export async function GET(_request: Request, { params }: RouteContext<"/api/proofs/[kind]/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Silakan masuk dulu.", { status: 401 });

  const { kind: rawKind, id } = await params;
  const kind = PROOF_KINDS.find((value) => value === rawKind);
  const proof = kind ? await findProof(kind, id.slice(0, 36)) : null;
  if (!proof?.key || !(await getReadableFund(user, proof.fundId))) {
    return new Response("Bukti tidak ditemukan.", { status: 404 });
  }

  const noStore = { "Cache-Control": "private, no-store" };
  const url = await getPresignedUrl(proof.key);
  if (url) return new Response(null, { status: 302, headers: { ...noStore, Location: url } });
  return new Response(await readLocalObject(proof.key), {
    headers: {
      ...noStore,
      "Content-Type": proof.type ?? "application/octet-stream",
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
