// Kerangka form simpan data: mengirim FormData ke Server Action, menampilkan
// error per isian, toast hasil, lalu (opsional) pindah halaman. Dipakai semua
// form fitur supaya perilakunya sama dan tidak perlu menulis ulang
// useActionState di setiap form.
//
//   <ActionForm action={saveAsset} submitLabel="Simpan" successMessage="Aset disimpan." successHref="/assets">
//     {(error) => <TextField name="name" label="Nama" error={error("name")} />}
//   </ActionForm>
//
// onSubmit + startTransition (bukan prop `action` pada <form>) supaya isian tidak
// dikosongkan React saat validasi gagal.
//
// Kapan pesan error per isian muncul dan hilang: hooks/use-field-errors.ts.

"use client";

import { LoaderCircleIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { startTransition, useActionState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { useActionResult } from "@/hooks/use-action-result";
import { FieldEditContext, useFieldErrors, type FieldErrorOf } from "@/hooks/use-field-errors";
import { useVisitKey } from "@/hooks/use-on-leave";
import { notify } from "@/lib/notify";
import type { ActionResult } from "@/types/action-result";

type ActionFormProps<T> = {
  action: (state: ActionResult<T> | undefined, formData: FormData) => Promise<ActionResult<T>>;
  // Nilai tetap yang ikut dikirim, misal { fundId }.
  hidden?: Record<string, string>;
  submitLabel: string;
  pendingLabel?: string;
  successMessage?: string;
  // Halaman tujuan setelah berhasil; fungsi bila tergantung hasilnya (misal id baru).
  successHref?: string | ((data: T) => string);
  onSuccess?: (data: T) => void;
  children: (error: FieldErrorOf) => ReactNode;
  footer?: ReactNode;
};

// Isian, pilihan, dan pesan error dikosongkan saat pindah halaman.
export function ActionForm<T>(props: ActionFormProps<T>) {
  const visit = useVisitKey();
  return <ActionFormBody key={visit} {...props} />;
}

function ActionFormBody<T>({
  action,
  hidden,
  submitLabel,
  pendingLabel = "Menyimpan...",
  successMessage,
  successHref,
  onSuccess,
  children,
  footer,
}: ActionFormProps<T>) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState<ActionResult<T> | undefined, FormData>(action, undefined);
  const failure = state && !state.success ? state : undefined;
  const { errorOf, setErrors, clearError, validate, handleChange } = useFieldErrors();

  useActionResult(state, (result) => {
    if (result.success) {
      if (successMessage) notify.success(successMessage);
      onSuccess?.(result.data);
      if (successHref) router.push(typeof successHref === "function" ? successHref(result.data) : successHref);
    } else if (result.fieldErrors) {
      setErrors(result.fieldErrors);
    } else {
      notify.error(result.message);
    }
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate(event.currentTarget)) return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form noValidate onSubmit={handleSubmit} onChange={handleChange}>
      {Object.entries(hidden ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <FieldGroup>
        <FieldEditContext value={clearError}>{children(errorOf)}</FieldEditContext>
        {failure && !failure.fieldErrors && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {failure.message}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="lg" className="flex-1 sm:flex-none" disabled={pending}>
            {pending && <LoaderCircleIcon className="animate-spin" />}
            {pending ? pendingLabel : submitLabel}
          </Button>
          {footer}
        </div>
      </FieldGroup>
    </form>
  );
}
