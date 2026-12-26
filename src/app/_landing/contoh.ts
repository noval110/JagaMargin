import { hitungUntung } from "@/domain/uang";
import type { TarifHitung } from "@/domain/types";

// Angka contoh landing dan halaman masuk; sama dengan toko contoh di spec bagian 2.

export const BIAYA_PROSES_CONTOH = 1250;

export function tarifContoh(persen: number): TarifHitung {
  return { persen, biayaTetap: BIAYA_PROSES_CONTOH, batasMaksimal: null };
}

export const KAOS = { nama: "Kaos polos katun", gambar: "kaos", harga: 30000, modal: 24500 };

const PRODUK_15 = {
  chino: { nama: "Celana chino", harga: 95000, modal: 82000 },
  kaos: { nama: "Kaos polos katun", harga: 30000, modal: 24500 },
  topi: { nama: "Topi kanvas", harga: 45000, modal: 30000 },
};

/** Batang produk contoh setelah tarif Fashion naik ke 15%. */
export function batangContoh(kunci: keyof typeof PRODUK_15) {
  const p = PRODUK_15[kunci];
  return { nama: p.nama, ...hitungUntung(p, tarifContoh(15)) };
}
