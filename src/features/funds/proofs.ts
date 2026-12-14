// Foto/PDF bukti untuk catatan dana titipan: periksa isi file, unggah, dan hapus.
//
// Jenis file dikenali dari byte awalnya, bukan dari nama atau tipe yang dikirim
// browser, karena keduanya bisa dipalsukan.

import "server-only";
import { after } from "next/server";
import { logError } from "@/lib/error-log";
import { deleteObject, putObject } from "@/lib/storage";
import { PROOF_MAX_BYTES, type PROOF_TYPES } from "./constants";

type ProofType = (typeof PROOF_TYPES)[number];
const EXTENSIONS: Record<ProofType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

// file null + remove false = bukti lama dibiarkan.
export type ProofInput = { file: { bytes: Uint8Array<ArrayBuffer>; type: ProofType } | null; remove: boolean };

export async function readProof(formData: FormData): Promise<ProofInput | { error: string }> {
  const file = formData.get("proof");
  const remove = formData.get("removeProof") === "1";
  if (!(file instanceof File) || file.size === 0) return { file: null, remove };
  if (file.size > PROOF_MAX_BYTES) return { error: "Ukuran file maksimal 4 MB" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectType(bytes);
  return type ? { file: { bytes, type }, remove: false } : { error: "Pakai foto JPG, PNG, WebP, atau PDF" };
}

// Kolom database untuk bukti baru; undefined = tidak berubah.
export async function storeProof(fundId: string, proof: ProofInput) {
  if (proof.file) {
    const key = `proofs/${fundId}/${crypto.randomUUID()}.${EXTENSIONS[proof.file.type]}`;
    await putObject(key, proof.file.bytes, proof.file.type);
    return { proofKey: key, proofType: proof.file.type as string };
  }
  return proof.remove ? { proofKey: null, proofType: null } : undefined;
}

// Dihapus setelah respons terkirim; kegagalan dicatat di Error Log, tidak
// menggagalkan simpan.
export function discardProofs(keys: (string | null | undefined)[]) {
  const found = keys.filter((key): key is string => !!key);
  if (found.length === 0) return;
  after(async () => {
    for (const key of found) {
      await deleteObject(key).catch((error) => logError(error, { source: "EXTERNAL", action: "discardProofs" }));
    }
  });
}

function detectType(bytes: Uint8Array): ProofType | null {
  const startsWith = (signature: number[], offset = 0) =>
    signature.every((byte, index) => bytes[offset + index] === byte);
  if (startsWith([0xff, 0xd8, 0xff])) return "image/jpeg";
  if (startsWith([0x89, 0x50, 0x4e, 0x47])) return "image/png";
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) return "image/webp";
  if (startsWith([0x25, 0x50, 0x44, 0x46])) return "application/pdf";
  return null;
}
