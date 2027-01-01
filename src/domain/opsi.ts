// Empat pilihan harga untuk produk yang terdampak kenaikan biaya.

import { formatRupiah } from "./format";
import type { OpsiHarga, Rupiah, TarifHitung } from "./types";
import { hitungUntung } from "./uang";

export interface ProdukOpsi {
  nama: string;
  harga: Rupiah;
  modal: Rupiah;
  isiPaket?: number;
}

const KELIPATAN = 1000;
const ISI_PAKET = 3;
/** Naik harga dianggap cukup kalau untung baru minimal 80% untung lama. */
const TARGET_UNTUNG = 0.8;
/** Batas pencarian supaya tidak berputar selamanya kalau potongan >= harga. */
const MAKS_LANGKAH = 10000;

export function opsiHarga(
  produk: ProdukOpsi,
  tarifLama: TarifHitung,
  tarifBaru: TarifHitung,
): OpsiHarga[] {
  const isi = produk.isiPaket ?? 1;
  const untungLama = hitungUntung(produk, tarifLama).untung;
  const untungBaru = hitungUntung(produk, tarifBaru).untung;
  return [
    naikHarga(produk, isi, untungLama, tarifBaru),
    paket(produk, isi, untungBaru, tarifBaru),
    {
      jenisOpsi: "kurangi_promo",
      tersedia: false,
      hargaBaru: produk.harga,
      isiPaketBaru: isi,
      untungBaru,
      catatan: "Data promo belum tersedia, jadi pilihan ini belum bisa dihitung.",
    },
    {
      jenisOpsi: "berhenti_jual",
      tersedia: true,
      hargaBaru: produk.harga,
      isiPaketBaru: isi,
      untungBaru: 0,
      catatan: "Produk tidak dijual lagi, jadi tidak ada untung maupun rugi.",
    },
  ];
}

function naikHarga(
  produk: ProdukOpsi,
  isi: number,
  untungLama: Rupiah,
  tarifBaru: TarifHitung,
): OpsiHarga {
  const target = untungLama > 0 ? TARGET_UNTUNG * untungLama : 0;
  let harga = (Math.floor(produk.harga / KELIPATAN) + 1) * KELIPATAN;
  for (let i = 0; i < MAKS_LANGKAH; i++, harga += KELIPATAN) {
    const untung = hitungUntung({ ...produk, harga }, tarifBaru).untung;
    if (untung >= target) {
      return {
        jenisOpsi: "naik_harga",
        tersedia: true,
        hargaBaru: harga,
        isiPaketBaru: isi,
        untungBaru: untung,
        catatan: `Naik ${formatRupiah(harga - produk.harga)} ke ${formatRupiah(harga)}`,
      };
    }
  }
  return {
    jenisOpsi: "naik_harga",
    tersedia: false,
    hargaBaru: produk.harga,
    isiPaketBaru: isi,
    untungBaru: hitungUntung(produk, tarifBaru).untung,
    catatan: "Kenaikan harga tidak bisa menutup biaya baru.",
  };
}

function paket(
  produk: ProdukOpsi,
  isi: number,
  untungBaru: Rupiah,
  tarifBaru: TarifHitung,
): OpsiHarga {
  if (isi > 1) {
    return {
      jenisOpsi: "paket",
      tersedia: false,
      hargaBaru: produk.harga,
      isiPaketBaru: isi,
      untungBaru,
      catatan: "Sudah dijual dalam paket.",
    };
  }
  const harga = produk.harga * ISI_PAKET;
  const untung = hitungUntung({ harga, modal: produk.modal, isiPaket: ISI_PAKET }, tarifBaru).untung;
  return {
    jenisOpsi: "paket",
    tersedia: true,
    hargaBaru: harga,
    isiPaketBaru: ISI_PAKET,
    untungBaru: untung,
    catatan: `Paket isi ${ISI_PAKET} seharga ${formatRupiah(harga)}`,
  };
}

/** Opsi tersedia dengan untung tertinggi; kalau seri, yang lebih dulu di daftar. */
export function opsiTerbaik(opsi: OpsiHarga[]): OpsiHarga {
  let terbaik: OpsiHarga | undefined;
  for (const o of opsi) {
    if (o.tersedia && (terbaik === undefined || o.untungBaru > terbaik.untungBaru)) terbaik = o;
  }
  if (!terbaik) throw new Error("Tidak ada opsi yang tersedia.");
  return terbaik;
}
