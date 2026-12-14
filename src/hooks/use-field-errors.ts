// Pesan error per isian, dipakai ActionForm, ActionDialog, dan form login supaya
// perilakunya sama:
//
// - Form memakai `noValidate`: balon peringatan bawaan browser tidak muncul. Isian
//   wajib dan format email dicek `validate` saat dikirim, pesannya tampil di bawah
//   isian. Aturan lain tetap dicek server (zod), lalu dipasang lewat `setErrors`.
// - Pesan satu isian hilang begitu isian itu diubah.
//
// Isian yang bukan <input> biasa (DatePicker, OptionSelect, ...) tidak memunculkan
// event change, jadi melapor sendiri lewat FieldEditContext.

"use client";

import { createContext, useCallback, useState, type FormEvent } from "react";

export type FieldErrorOf = (name: string) => string | undefined;

type FieldErrors = Record<string, string[] | undefined>;
type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export const FieldEditContext = createContext<(name: string | undefined) => void>(() => {});

// data-field: isian yang terlihat pada NumberInput tidak punya name.
const keyOf = (control: Control) => control.dataset.field || control.name || control.id;

const isControl = (element: Element): element is Control =>
  element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement;

function messageOf(control: Control) {
  if (control.validity.valueMissing) {
    // Tersembunyi (DatePicker, OptionSelect) atau radio: dipilih, bukan diketik.
    const isChoice = control.type === "radio" || control.getAttribute("aria-hidden") === "true";
    return isChoice ? "Wajib dipilih" : "Wajib diisi";
  }
  if (control.type === "email" && control.validity.typeMismatch) return "Format email tidak valid";
  return control.validationMessage;
}

function focusControl(control: Control) {
  // Input milik DatePicker tidak terlihat; yang difokus tombolnya.
  const isHidden = control.tabIndex < 0;
  const button = isHidden && control.closest("[data-slot=field]")?.querySelector("button");
  (button || control).focus();
}

export function useFieldErrors() {
  const [errors, setErrors] = useState<FieldErrors>({});

  const clearError = useCallback((name: string | undefined) => {
    if (!name) return;
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
  }, []);

  // false = ada isian yang belum benar; form jangan dikirim.
  function validate(form: HTMLFormElement) {
    const invalid = [...form.elements].filter(isControl).filter((control) => !control.checkValidity());
    const found: FieldErrors = {};
    for (const control of invalid) found[keyOf(control)] ??= [messageOf(control)];
    setErrors(found);
    if (invalid.length > 0) focusControl(invalid[0]);
    return invalid.length === 0;
  }

  function handleChange(event: FormEvent<HTMLFormElement>) {
    const target = event.target as Element;
    if (isControl(target)) clearError(keyOf(target));
  }

  const errorOf: FieldErrorOf = (name) => errors[name]?.[0];

  return { errorOf, setErrors, clearError, validate, handleChange };
}
