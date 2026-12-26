"use client";

import { useEffect, type RefObject } from "react";

/**
 * Sesudah aksi form mengembalikan state baru, pindahkan fokus ke kolom pertama yang salah
 * supaya pembaca layar langsung mendengar pesan kolom itu (lewat aria-describedby).
 */
export function useFokusKolomSalah(form: RefObject<HTMLFormElement | null>, state: unknown): void {
  useEffect(() => {
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [form, state]);
}
