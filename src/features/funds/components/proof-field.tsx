// Isian foto bukti (opsional). Foto dari kamera HP dikecilkan di browser lebih
// dulu (sisi terpanjang 1600px, JPEG) supaya cepat terkirim dan tidak melewati
// batas 4 MB; PDF dikirim apa adanya.

"use client";

import { CameraIcon, XIcon } from "lucide-react";
import { useContext, useRef, useState, type ChangeEvent } from "react";
import { FormField } from "@/components/text-field";
import { Button } from "@/components/ui/button";
import { FieldEditContext } from "@/hooks/use-field-errors";
import { PROOF_TYPES } from "../constants";

const MAX_SIDE = 1600;

async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext("2d")!;
    // Latar putih: PNG transparan menjadi hitam bila langsung diubah ke JPEG.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
    return blob ? new File([blob], "bukti.jpg", { type: "image/jpeg" }) : file;
  } catch {
    // Format yang tidak dikenal browser (misal HEIC di Windows): biarkan server
    // yang menolak dengan pesan jelas.
    return file;
  }
}

export function ProofField({
  id = "proof",
  currentHref,
  error,
}: {
  id?: string;
  currentHref?: string | null;
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [busy, setBusy] = useState(false);
  const reportEdit = useContext(FieldEditContext);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const original = input.files?.[0];
    if (!original) {
      setFileName(null);
      return;
    }
    setBusy(true);
    const transfer = new DataTransfer();
    transfer.items.add(await shrink(original));
    input.files = transfer.files;
    setFileName(original.name);
    setRemoved(false);
    setBusy(false);
  }

  function clear() {
    if (inputRef.current) inputRef.current.value = "";
    if (!fileName) setRemoved(true);
    setFileName(null);
    reportEdit("proof");
  }

  const hasCurrent = !!currentHref && !removed && !fileName;
  return (
    <FormField id={id} label="Foto bukti" description="Nota, kuitansi, atau bukti transfer." error={error}>
      <input
        ref={inputRef}
        id={id}
        name="proof"
        type="file"
        accept={PROOF_TYPES.join(",")}
        onChange={handleChange}
        className="sr-only"
        tabIndex={-1}
      />
      {removed && <input type="hidden" name="removeProof" value="1" />}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="group-data-[invalid=true]/field:border-destructive"
        >
          <CameraIcon />
          {busy ? "Menyiapkan foto..." : fileName || hasCurrent ? "Ganti bukti" : "Pilih foto atau PDF"}
        </Button>
        {hasCurrent && (
          <a
            href={currentHref}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2 text-sm font-semibold text-brand-soft-foreground hover:underline"
          >
            Lihat bukti
          </a>
        )}
        {fileName && <span className="max-w-52 truncate text-sm text-muted-foreground">{fileName}</span>}
        {(fileName || hasCurrent) && (
          <Button type="button" variant="ghost" size="icon" aria-label="Hapus bukti" onClick={clear}>
            <XIcon />
          </Button>
        )}
      </div>
    </FormField>
  );
}
