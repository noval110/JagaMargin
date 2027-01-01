// AI palsu: membaca pengumuman dengan regex dan menjalankan agen dengan aturan tetap.
// Dipakai saat AI_API_KEY kosong (pengembangan, demo, test).

import { formatRupiah, NAMA_BULAN, parsePersen, parseRupiah } from "@/domain/format";
import {
  NAMA_FUNGSI,
  type HasilBacaan,
  type KolomBacaan,
  type NamaFungsi,
  type OpsiHarga,
  type Sorotan,
} from "@/domain/types";
import type {
  AI,
  AlatAgen,
  DampakProduk,
  HasilAmbilProduk,
  HasilBandingkanOpsi,
  HasilHitungDampak,
  HasilSimpanTarif,
  PilihanUsulan,
} from "./contract";

/** Teks contoh di layar pengumuman (docs/spec-layar.md 5.5). */
export const TEKS_CONTOH = {
  lengkap:
    "Kepada penjual Marketplace A,\n\nMelalui pengumuman tanggal 1 Oktober 2026 ini, kami menyampaikan penyesuaian biaya administrasi yang berlaku mulai 1 Januari 2027.\n\nUntuk kategori Fashion, biaya administrasi berubah dari 8% menjadi 15% dari harga jual. Biaya proses pesanan tetap Rp1.250 per pesanan.\n\nKategori lain tidak mengalami perubahan.",
  tanpaTanggal:
    "Kepada penjual Marketplace A,\n\nKami menyampaikan penyesuaian biaya administrasi. Untuk kategori Fashion, biaya administrasi berubah dari 8% menjadi 15% dari harga jual. Biaya proses pesanan tetap Rp1.250 per pesanan.",
  bukanBiaya:
    "Selamat! Toko kamu terpilih mengikuti pelatihan foto produk gratis. Daftar sekarang karena kursinya terbatas.",
} as const;

const RUPIAH = String.raw`Rp\s?\d{1,3}(?:\.\d{3})*`;
const PERSEN = String.raw`\d+(?:[.,]\d+)?%`;
const POLA_TANGGAL = new RegExp(String.raw`(\d{1,2})\s+(${NAMA_BULAN.join("|")})\s+(\d{4})`, "g");
/** Kata sesudah nama kategori yang bukan bagian dari nama kategori. */
const BUKAN_KATEGORI = new Set([
  "biaya",
  "turun",
  "naik",
  "berubah",
  "dari",
  "tidak",
  "akan",
  "mengalami",
  "yang",
  "mulai",
  "menjadi",
  "di",
  "pada",
  "untuk",
  "dan",
  "ke",
  "sebesar",
]);

/**
 * Ekstraksi pengumuman tanpa jeda. Sinkron dan murni supaya bisa dipakai seed.
 * Sorotan hanya menunjuk bagian nilai, misalnya "8%" atau "1 Oktober 2026".
 */
export function ekstrakBacaan(teks: string): HasilBacaan {
  const kolom: KolomBacaan = {
    marketplace: null,
    kategori: null,
    persenLama: null,
    persenBaru: null,
    tglDiumumkan: null,
    tglBerlaku: null,
    biayaTetap: null,
    batasMaksimal: null,
  };
  const sorotan: Sorotan[] = [];
  const sorot = (mulai: number, panjang: number, k: keyof KolomBacaan) =>
    sorotan.push({ mulai, selesai: mulai + panjang, kolom: k });

  const mp = /\b(Marketplace\s+[A-Z0-9][A-Za-z0-9]*)/.exec(teks);
  if (mp) {
    kolom.marketplace = mp[1].replace(/\s+/g, " ");
    sorot(mp.index, mp[1].length, "marketplace");
  }

  // Flag i membuat \p{Lu} ikut cocok dengan huruf kecil, jadi huruf kapital dicek ulang
  // supaya "Kategori lain" tidak terbaca sebagai nama kategori.
  const kat = [...teks.matchAll(/(kategori\s+)(\p{L}+)(?:(\s+)(\p{L}+))?/giu)].find((m) =>
    /^\p{Lu}/u.test(m[2]),
  );
  if (kat && kat.index !== undefined) {
    let nilai = kat[2];
    if (kat[4] && !BUKAN_KATEGORI.has(kat[4].toLowerCase())) nilai += kat[3] + kat[4];
    kolom.kategori = nilai.replace(/\s+/g, " ");
    sorot(kat.index + kat[1].length, nilai.length, "kategori");
  }

  const ubah = new RegExp(`(dari\\s+)(${PERSEN})(\\s+menjadi\\s+)(${PERSEN})`, "i").exec(teks);
  if (ubah) {
    const awalLama = ubah.index + ubah[1].length;
    const awalBaru = awalLama + ubah[2].length + ubah[3].length;
    kolom.persenLama = parsePersen(ubah[2]);
    kolom.persenBaru = parsePersen(ubah[4]);
    sorot(awalLama, ubah[2].length, "persenLama");
    sorot(awalBaru, ubah[4].length, "persenBaru");
  } else {
    const jadi = new RegExp(`(menjadi\\s+)(${PERSEN})`, "i").exec(teks);
    if (jadi) {
      kolom.persenBaru = parsePersen(jadi[2]);
      sorot(jadi.index + jadi[1].length, jadi[2].length, "persenBaru");
    }
  }

  for (const m of teks.matchAll(POLA_TANGGAL)) {
    const awal = m.index ?? 0;
    const sebelum = teks.slice(Math.max(0, awal - 30), awal);
    const bulan = NAMA_BULAN.indexOf(m[2]) + 1;
    const tanggal = `${m[3]}-${String(bulan).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
    if (/(mulai|berlaku)(\s+tanggal)?\s+$/i.test(sebelum)) {
      if (kolom.tglBerlaku === null) {
        kolom.tglBerlaku = tanggal;
        sorot(awal, m[0].length, "tglBerlaku");
      }
    } else if (/(tanggal|diumumkan)\s+$/i.test(sebelum)) {
      if (kolom.tglDiumumkan === null) {
        kolom.tglDiumumkan = tanggal;
        sorot(awal, m[0].length, "tglDiumumkan");
      }
    }
  }

  const proses = new RegExp(`(proses[^.]*?)(${RUPIAH})`, "i").exec(teks);
  if (proses) {
    kolom.biayaTetap = parseRupiah(proses[2]);
    sorot(proses.index + proses[1].length, proses[2].length, "biayaTetap");
  }

  const batas = new RegExp(`(maksimal\\s+)(${RUPIAH})`, "i").exec(teks);
  if (batas) {
    kolom.batasMaksimal = parseRupiah(batas[2]);
    sorot(batas.index + batas[1].length, batas[2].length, "batasMaksimal");
  }

  sorotan.sort((a, b) => a.mulai - b.mulai);
  return { bukanBiaya: !new RegExp(PERSEN).test(teks), teks, kolom, sorotan };
}

export interface OpsiAIPalsu {
  /** Jeda buatan saat membaca, ms. Default 600. */
  jedaBaca?: number;
  /** Jeda buatan sebelum tiap langkah agen, ms. Default 500. */
  jedaLangkah?: number;
}

const tidur = (ms: number) => (ms > 0 ? new Promise<void>((r) => setTimeout(r, ms)) : Promise.resolve());

declare global {
  var __jagamarginAIPalsuSudahGagal: boolean | undefined;
}

/** Untuk test: simulasi AI_PALSU_GAGAL_LANGKAH bisa terjadi lagi. */
export function resetSimulasiGagal(): void {
  globalThis.__jagamarginAIPalsuSudahGagal = false;
}

function cekSimulasiGagal(urutan: number): void {
  const n = Number(process.env.AI_PALSU_GAGAL_LANGKAH);
  if (!Number.isInteger(n) || n !== urutan || globalThis.__jagamarginAIPalsuSudahGagal) return;
  globalThis.__jagamarginAIPalsuSudahGagal = true;
  throw new Error("AI tidak menjawab");
}

function judulDanAlasan(
  opsi: OpsiHarga,
  nama: string,
  hargaLama: number,
  dampak: DampakProduk,
  biayaTetap: number,
): { judul: string; alasan: string } {
  const kecil = nama.toLowerCase();
  switch (opsi.jenisOpsi) {
    case "naik_harga": {
      const selisih = formatRupiah(opsi.hargaBaru - hargaLama);
      const rugi = formatRupiah(Math.abs(dampak.untungBaru));
      const akhir =
        opsi.untungBaru < dampak.untungLama
          ? "cukup untuk mendekati untung semula."
          : "membuat produk ini untung lagi.";
      return {
        judul: `Naikkan harga ${kecil}`,
        alasan: `Dengan harga lama, tiap pesanan rugi ${rugi}. Naik ${selisih} ${akhir}`,
      };
    }
    case "paket": {
      const satuan = kecil.includes("kaus kaki") ? "satu pasang" : "satu barang";
      return {
        judul: `Jual ${kecil} dalam paket isi ${opsi.isiPaketBaru}`,
        alasan: `Biaya proses ${formatRupiah(biayaTetap)} terlalu besar untuk ${satuan}. Dalam paket, biaya itu hanya kena sekali.`,
      };
    }
    case "berhenti_jual":
      return {
        judul: `Berhenti jual ${kecil}`,
        alasan: "Semua pilihan lain masih rugi. Dengan berhenti jual, produk ini tidak menambah rugi.",
      };
    case "kurangi_promo":
      return {
        judul: `Kurangi promo ${kecil}`,
        alasan: "Promo membuat tiap pesanan rugi. Dengan promo dikurangi, produk ini untung lagi.",
      };
  }
}

/** Satu usulan per produk rugi: opsi tersedia dengan untungBaru tertinggi. */
function susunUsulan(
  bandingkan: HasilBandingkanOpsi,
  dampak: HasilHitungDampak,
  produk: HasilAmbilProduk,
  tarif: HasilSimpanTarif | undefined,
): PilihanUsulan[] {
  const biayaTetap = tarif?.tarif.biayaTetap ?? 0;
  const hasil: PilihanUsulan[] = [];
  for (const p of bandingkan.perProduk) {
    const tersedia = p.opsi.filter((o) => o.tersedia);
    if (tersedia.length === 0) continue;
    const terbaik = tersedia.reduce((a, b) => (b.untungBaru > a.untungBaru ? b : a));
    const d = dampak.dampak.find((x) => x.produkId === p.produkId);
    const prod = produk.terdampak.find((x) => x.id === p.produkId);
    if (!d || !prod) continue;
    hasil.push({
      produkId: p.produkId,
      jenisOpsi: terbaik.jenisOpsi,
      hargaBaru: terbaik.hargaBaru,
      isiPaketBaru: terbaik.isiPaketBaru,
      ...judulDanAlasan(terbaik, prod.nama, prod.harga, d, biayaTetap),
    });
  }
  return hasil;
}

export function buatAIPalsu(opsi: OpsiAIPalsu = {}): AI {
  const jedaBaca = opsi.jedaBaca ?? 600;
  const jedaLangkah = opsi.jedaLangkah ?? 500;

  return {
    async bacaPengumuman(input) {
      await tidur(jedaBaca);
      let teks = input.teks?.trim() ?? "";
      // PDF belum bisa dibaca tanpa AI asli, jadi dianggap berisi contoh "Lengkap".
      if (!teks && input.pdf) teks = TEKS_CONTOH.lengkap;
      return ekstrakBacaan(teks);
    },

    async jalankanAgen(konteks, alat: AlatAgen) {
      const hasil: Partial<Record<NamaFungsi, unknown>> = { ...konteks.selesai };
      for (const [i, fungsi] of NAMA_FUNGSI.entries()) {
        if (hasil[fungsi] !== undefined) continue;
        cekSimulasiGagal(i + 1);
        await tidur(jedaLangkah);
        switch (fungsi) {
          case "simpan_tarif":
            hasil[fungsi] = await alat.simpan_tarif();
            break;
          case "cek_jeda_pemberitahuan":
            hasil[fungsi] = await alat.cek_jeda_pemberitahuan();
            break;
          case "ambil_produk_terdampak":
            hasil[fungsi] = await alat.ambil_produk_terdampak();
            break;
          case "hitung_dampak":
            hasil[fungsi] = await alat.hitung_dampak();
            break;
          case "bandingkan_opsi": {
            const dampak = hasil.hitung_dampak as HasilHitungDampak;
            const produkIds = dampak.dampak.filter((d) => d.rugi).map((d) => d.produkId);
            hasil[fungsi] = await alat.bandingkan_opsi({ produkIds });
            break;
          }
          case "buat_usulan": {
            const usulan = susunUsulan(
              hasil.bandingkan_opsi as HasilBandingkanOpsi,
              hasil.hitung_dampak as HasilHitungDampak,
              hasil.ambil_produk_terdampak as HasilAmbilProduk,
              hasil.simpan_tarif as HasilSimpanTarif | undefined,
            );
            hasil[fungsi] = await alat.buat_usulan({ usulan });
            break;
          }
        }
      }
    },
  };
}
