"use client";

import { useActionState, useRef } from "react";
import { Field, Input, KotakPesan, Tombol, useFokusKolomSalah } from "@/components";
import { aksiMasuk, type StateMasuk } from "@/app/_aksi/akun";
import { TombolCobaDemo } from "@/app/_landing/TombolCobaDemo";

const awal: StateMasuk = {};

export function FormMasuk() {
  const [state, formAction, pending] = useActionState(aksiMasuk, awal);
  const errEmail = state.errorKolom?.email;
  const errSandi = state.errorKolom?.sandi;
  const formRef = useRef<HTMLFormElement>(null);
  useFokusKolomSalah(formRef, state);

  return (
    <>
      {/* noValidate: pesan kolom kosong datang dari validasi server supaya sama di semua browser. */}
      <form ref={formRef} action={formAction} noValidate className="flex flex-col gap-4 px-6 pb-7 sm:px-8">
        {state.error && <KotakPesan jenis="error">{state.error}</KotakPesan>}
        <Field label="Email" htmlFor="email" error={errEmail}>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="nama@toko.com"
            defaultValue={state.email}
            key={state.email}
            salah={!!errEmail}
          />
        </Field>
        <Field label="Kata sandi" htmlFor="sandi" error={errSandi}>
          <Input
            id="sandi"
            name="sandi"
            type="password"
            autoComplete="current-password"
            salah={!!errSandi}
          />
        </Field>
        <Tombol type="submit" penuh sedangMemproses={pending} teksMemproses="Memproses…" className="mt-2">
          Masuk
        </Tombol>
      </form>

      <div className="flex flex-col gap-3 border-t border-garis bg-latarkaki px-6 py-6 sm:px-8">
        <p className="text-[15px] font-semibold text-hitam">
          Belum punya akun? Lihat dulu dengan toko contoh.
        </p>
        <TombolCobaDemo varian="sekunder" penuh />
      </div>
    </>
  );
}
