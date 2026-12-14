// Satu baris form: label + isian + keterangan + pesan error.
// <FormField> untuk isian apa pun (DatePicker, NumberInput, OptionSelect, ...),
// <TextField> untuk teks biasa.

import type { ComponentProps, ReactNode } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function FormField({
  id,
  label,
  description,
  error,
  children,
}: {
  id: string;
  label: string;
  description?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <Field data-invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children}
      {description && !error && <FieldDescription>{description}</FieldDescription>}
      <FieldError>{error}</FieldError>
    </Field>
  );
}

type TextFieldProps = ComponentProps<typeof Input> & {
  name: string;
  label: string;
  description?: ReactNode;
  error?: string;
};

export function TextField({ name, label, description, error, ...inputProps }: TextFieldProps) {
  return (
    <FormField id={name} label={label} description={description} error={error}>
      <Input id={name} name={name} aria-invalid={!!error} {...inputProps} />
    </FormField>
  );
}
