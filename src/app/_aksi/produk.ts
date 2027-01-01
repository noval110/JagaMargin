"use server";

import { revalidatePath } from "next/cache";
import { parseRupiah } from "@/domain/format";
import { butuhSesi } from "@/server/auth";
import { tambahProduk } from "@/server/services/produk";
import { pesanGalat, teks } from "./bantu";

export interface StateTambahProduk {
  ok?: boolean;
  error?: string;
  /** Kunci: nama, kategori, harga, modal. */
  errorKolom?: Record<string, string>;
}

/** Form field: "nama", "kategori", "harga", "modal" (harga/modal boleh "45.000" atau "Rp45.000"). */
export async function aksiTambahProduk(_prev: StateTambahProduk, form: FormData): Promise<StateTambahProduk> {
  const sesi = await butuhSesi();
  const errorKolom: Record<string, string> = {};
  const angka = (kolom: "harga" | "modal", label: string): number | undefined => {
    const isi = teks(form.get(kolom)).trim();
    if (!isi) {
      errorKolom[kolom] = `${label} wajib diisi.`;
      return undefined;
    }
    const n = parseRupiah(isi);
    if (n === null) errorKolom[kolom] = `Tulis ${label.toLowerCase()} dalam angka, misalnya 45.000.`;
    return n ?? undefined;
  };
  const harga = angka("harga", "Harga jual");
  const modal = angka("modal", "Modal");

  try {
    const hasil = await tambahProduk(sesi.tokoId, {
      nama: teks(form.get("nama")),
      kategori: teks(form.get("kategori")),
      harga: harga ?? Number.NaN,
      modal: modal ?? Number.NaN,
    });
    if (!hasil.ok) return { errorKolom: { ...hasil.errorKolom, ...errorKolom } };
  } catch (e) {
    return { error: pesanGalat(e, "Gagal menambah produk") };
  }
  revalidatePath("/produk");
  revalidatePath("/ringkasan");
  return { ok: true };
}
