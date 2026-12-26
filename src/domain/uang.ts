// Rumus untung per pesanan. Semua uang bilangan bulat rupiah.

import type { Rupiah, TarifBiaya, TarifHitung } from "./types";

export interface ProdukHitung {
  harga: Rupiah;
  modal: Rupiah;
  /** Default 1. */
  isiPaket?: number;
}

export interface HasilUntung {
  potongan: Rupiah;
  biayaProses: Rupiah;
  untung: Rupiah;
  sisa: Rupiah;
}

/** Potongan marketplace untuk satu pesanan, dibulatkan ke rupiah terdekat. */
export function hitungPotongan(harga: Rupiah, tarif: TarifHitung): Rupiah {
  // Persen diubah ke basis poin bulat dulu supaya 15 × 95000 / 100 tidak jadi 14249,999.
  const basisPoin = Math.round(tarif.persen * 100);
  const potongan = Math.round((basisPoin * harga) / 10000);
  return tarif.batasMaksimal == null ? potongan : Math.min(potongan, tarif.batasMaksimal);
}

export function hitungUntung(produk: ProdukHitung, tarif: TarifHitung): HasilUntung {
  const isi = produk.isiPaket ?? 1;
  const potongan = hitungPotongan(produk.harga, tarif);
  const biayaProses = tarif.biayaTetap;
  const sisa = produk.harga - produk.modal * isi;
  return { potongan, biayaProses, sisa, untung: sisa - potongan - biayaProses };
}

/**
 * Harga bulat terkecil dengan untung >= 0.
 * Infinity kalau tidak ada harga yang bisa impas (persen >= 100 tanpa batas potongan).
 */
export function titikImpas(produk: ProdukHitung, tarif: TarifHitung): Rupiah {
  const untungDi = (harga: Rupiah) => hitungUntung({ ...produk, harga }, tarif).untung;
  if (tarif.persen >= 100 && tarif.batasMaksimal == null) return Infinity;

  const biaya = produk.modal * (produk.isiPaket ?? 1) + tarif.biayaTetap;
  let hi =
    tarif.batasMaksimal != null
      ? biaya + tarif.batasMaksimal
      : Math.ceil((biaya * 100) / (100 - tarif.persen)) + 1;
  hi = Math.max(hi, 0);
  while (untungDi(hi) < 0) hi = hi * 2 + 1;

  // Untung tidak pernah turun saat harga naik, jadi pencarian biner aman.
  let lo = 0;
  while (lo < hi) {
    const tengah = Math.floor((lo + hi) / 2);
    if (untungDi(tengah) >= 0) hi = tengah;
    else lo = tengah + 1;
  }
  return lo;
}

/** null kalau persen yang dipilih atau biaya tetap belum diketahui. */
export function tarifDari(t: TarifBiaya, pilih: "lama" | "baru"): TarifHitung | null {
  const persen = pilih === "lama" ? t.persenLama : t.persenBaru;
  if (persen == null || t.biayaTetap == null) return null;
  return { persen, biayaTetap: t.biayaTetap, batasMaksimal: t.batasMaksimal };
}
