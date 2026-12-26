"use client";

import { useActionState, useRef, useState } from "react";
import { aksiTambahProduk, type StateTambahProduk } from "@/app/_aksi/produk";
import { Field, Input, KotakPesan, Select, Tombol, useFokusKolomSalah } from "@/components";

const awal: StateTambahProduk = {};
const KOSONG = { nama: "", kategori: "", harga: "", modal: "" };

export function FormTambahProduk({ kategori }: { kategori: string[] }) {
  const [state, formAction, pending] = useActionState(aksiTambahProduk, awal);
  // Field dikendalikan supaya isian tidak hilang saat server mengembalikan error;
  // React mengosongkan field tak terkendali setiap aksi selesai.
  const [isi, setIsi] = useState(KOSONG);
  const [stateTerakhir, setStateTerakhir] = useState(state);
  const [suksesTerlihat, setSuksesTerlihat] = useState(false);

  if (state !== stateTerakhir) {
    setStateTerakhir(state);
    setSuksesTerlihat(!!state.ok);
    if (state.ok) setIsi(KOSONG);
  }

  const ubah = (kolom: keyof typeof KOSONG) => (e: { target: { value: string } }) => {
    setIsi((lama) => ({ ...lama, [kolom]: e.target.value }));
    setSuksesTerlihat(false);
  };
  const err = state.errorKolom ?? {};
  const formRef = useRef<HTMLFormElement>(null);
  useFokusKolomSalah(formRef, state);

  return (
    <form ref={formRef} action={formAction} noValidate className="mt-4 flex flex-col gap-4">
      {state.error && <KotakPesan jenis="error">{state.error}</KotakPesan>}
      <Field label="Nama produk" htmlFor="nama" error={err.nama}>
        <Input
          id="nama"
          name="nama"
          placeholder="Misalnya jaket hoodie"
          autoComplete="off"
          value={isi.nama}
          onChange={ubah("nama")}
          salah={!!err.nama}
        />
      </Field>
      <Field label="Kategori" htmlFor="kategori" error={err.kategori}>
        <Select
          id="kategori"
          name="kategori"
          value={isi.kategori}
          onChange={ubah("kategori")}
          salah={!!err.kategori}
        >
          <option value="">Pilih kategori</option>
          {kategori.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Harga jual (Rp)" htmlFor="harga" error={err.harga}>
        <Input
          id="harga"
          name="harga"
          inputMode="numeric"
          autoComplete="off"
          placeholder="45.000"
          value={isi.harga}
          onChange={ubah("harga")}
          salah={!!err.harga}
        />
      </Field>
      <Field label="Modal (Rp)" htmlFor="modal" error={err.modal}>
        <Input
          id="modal"
          name="modal"
          inputMode="numeric"
          autoComplete="off"
          placeholder="30.000"
          value={isi.modal}
          onChange={ubah("modal")}
          salah={!!err.modal}
        />
      </Field>
      <Tombol type="submit" penuh sedangMemproses={pending} teksMemproses="Menyimpan…">
        Simpan produk
      </Tombol>
      <p role="status" className="min-h-5 text-sm font-semibold text-biru">
        {suksesTerlihat ? "Produk tersimpan." : ""}
      </p>
    </form>
  );
}
