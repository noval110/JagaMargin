// Data contoh "Toko Contoh" (docs/spec-layar.md bagian 2).
// Angka untung di hasil langkah ditulis tetap karena seed tidak boleh bergantung pada
// rumus di src/domain; nilainya mengikuti tabel spec.

import { ekstrakBacaan, TEKS_CONTOH } from "@/server/ai/palsu";
import { hashSandi } from "@/server/sandi";
import type {
  LogAgen,
  NamaFungsi,
  OpsiHarga,
  Produk,
  UsulanHarga,
  Waktu,
} from "@/domain/types";
import { NAMA_FUNGSI } from "@/domain/types";
import { dbKosong, idBaru, nonceSesiBaru, type Db } from "./db";

export const SEED_EMAIL = "demo@jagamargin.id";
export const SEED_SANDI = "demo12345";

interface ProdukContoh {
  nama: string;
  kategori: string;
  harga: number;
  modal: number;
  gambar: string | null;
  terjual: number;
}

const PRODUK_CONTOH: ProdukContoh[] = [
  { nama: "Celana chino", kategori: "Fashion", harga: 95000, modal: 82000, gambar: "celana", terjual: 41 },
  { nama: "Kaus kaki", kategori: "Fashion", harga: 12000, modal: 9500, gambar: "kauskaki", terjual: 126 },
  { nama: "Kaos polos katun", kategori: "Fashion", harga: 30000, modal: 24500, gambar: "kaos", terjual: 88 },
  { nama: "Kemeja flanel", kategori: "Fashion", harga: 120000, modal: 98000, gambar: "kemeja", terjual: 17 },
  { nama: "Topi kanvas", kategori: "Fashion", harga: 45000, modal: 30000, gambar: "topi", terjual: 23 },
  { nama: "Botol minum 600 ml", kategori: "Rumah tangga", harga: 48000, modal: 33000, gambar: "botol", terjual: 35 },
  { nama: "Kotak makan", kategori: "Rumah tangga", harga: 39000, modal: 26000, gambar: "kotakmakan", terjual: 28 },
  { nama: "Lap microfiber", kategori: "Rumah tangga", harga: 15000, modal: 9000, gambar: "lap", terjual: 47 },
  { nama: "Gantungan baju", kategori: "Rumah tangga", harga: 22000, modal: 14000, gambar: "gantungan", terjual: 33 },
  { nama: "Keset kaki", kategori: "Rumah tangga", harga: 35000, modal: 23000, gambar: "keset", terjual: 19 },
  { nama: "Sabun cuci muka", kategori: "Kecantikan", harga: 35000, modal: 24000, gambar: "sabun", terjual: 52 },
  { nama: "Pelembap bibir", kategori: "Kecantikan", harga: 25000, modal: 15000, gambar: "pelembap", terjual: 41 },
  { nama: "Masker wajah", kategori: "Kecantikan", harga: 12000, modal: 7000, gambar: null, terjual: 76 },
  { nama: "Sisir kayu", kategori: "Kecantikan", harga: 20000, modal: 11000, gambar: "sisir", terjual: 14 },
  { nama: "Kapas wajah", kategori: "Kecantikan", harga: 10000, modal: 6000, gambar: "kapas", terjual: 58 },
  { nama: "Buku catatan A5", kategori: "Alat tulis", harga: 18000, modal: 11500, gambar: "buku", terjual: 64 },
  { nama: "Pulpen gel", kategori: "Alat tulis", harga: 8000, modal: 4500, gambar: "pulpen", terjual: 72 },
  { nama: "Stabilo kuning", kategori: "Alat tulis", harga: 9000, modal: 5500, gambar: "stabilo", terjual: 39 },
  { nama: "Penggaris 30 cm", kategori: "Alat tulis", harga: 7000, modal: 3500, gambar: "penggaris", terjual: 25 },
  { nama: "Map plastik", kategori: "Alat tulis", harga: 5000, modal: 2500, gambar: "map", terjual: 61 },
];

/** Total terjual tiap produk contoh, kunci = nama. Dipakai test. */
export const TERJUAL_CONTOH: Record<string, number> = Object.fromEntries(
  PRODUK_CONTOH.map((p) => [p.nama, p.terjual]),
);

const TANGGAL_JUAL = ["2026-12-03", "2026-12-10", "2026-12-17"];

/** Untung per pesanan dengan tarif lama dan baru, sesuai tabel spec. */
const UNTUNG_FASHION: Record<string, [number, number]> = {
  "Celana chino": [4150, -2500],
  "Kaus kaki": [290, -550],
  "Kaos polos katun": [1850, -250],
  "Kemeja flanel": [11150, 2750],
  "Topi kanvas": [10150, 7000],
};
const UNTUNG_ALAT_TULIS: Record<string, [number, number]> = {
  "Buku catatan A5": [4420, 4600],
  "Pulpen gel": [2020, 2100],
  "Stabilo kuning": [1960, 2050],
  "Penggaris 30 cm": [2080, 2150],
  "Map plastik": [1200, 1250],
};

const TEKS_PENGUMUMAN_B =
  "Kepada penjual Marketplace B,\n\nMulai 1 November 2026, biaya administrasi kategori Alat tulis turun dari 6% menjadi 5% dari harga jual. Biaya proses pesanan Rp1.000 per pesanan.\n\nDiumumkan 1 Agustus 2026.";

interface UsulanContoh {
  nama: string;
  jenisOpsi: "naik_harga" | "paket";
  hargaBaru: number;
  isiPaketBaru: number;
  judul: string;
  alasan: string;
  opsi: OpsiHarga[];
}

function opsiTidakTersedia(harga: number, untungSekarang: number): OpsiHarga[] {
  return [
    { jenisOpsi: "kurangi_promo", tersedia: false, hargaBaru: harga, isiPaketBaru: 1, untungBaru: untungSekarang, catatan: "Tidak ada data promo" },
    { jenisOpsi: "berhenti_jual", tersedia: true, hargaBaru: harga, isiPaketBaru: 1, untungBaru: 0, catatan: "Produk tidak dijual lagi" },
  ];
}

const USULAN_CONTOH: UsulanContoh[] = [
  {
    nama: "Celana chino",
    jenisOpsi: "naik_harga",
    hargaBaru: 102000,
    isiPaketBaru: 1,
    judul: "Naikkan harga celana chino",
    alasan: "Dengan harga lama, tiap pesanan rugi Rp2.500. Naik Rp7.000 cukup untuk mendekati untung semula.",
    opsi: [
      { jenisOpsi: "naik_harga", tersedia: true, hargaBaru: 102000, isiPaketBaru: 1, untungBaru: 3450, catatan: "Harga naik ke Rp102.000" },
      { jenisOpsi: "paket", tersedia: true, hargaBaru: 285000, isiPaketBaru: 3, untungBaru: -5000, catatan: "Paket isi 3 seharga Rp285.000" },
      ...opsiTidakTersedia(95000, -2500),
    ],
  },
  {
    nama: "Kaus kaki",
    jenisOpsi: "paket",
    hargaBaru: 36000,
    isiPaketBaru: 3,
    judul: "Jual kaus kaki dalam paket isi 3",
    alasan: "Biaya proses Rp1.250 terlalu besar untuk satu pasang. Dalam paket, biaya itu hanya kena sekali.",
    opsi: [
      { jenisOpsi: "naik_harga", tersedia: true, hargaBaru: 13000, isiPaketBaru: 1, untungBaru: 300, catatan: "Harga naik ke Rp13.000" },
      { jenisOpsi: "paket", tersedia: true, hargaBaru: 36000, isiPaketBaru: 3, untungBaru: 850, catatan: "Paket isi 3 seharga Rp36.000" },
      ...opsiTidakTersedia(12000, -550),
    ],
  },
  {
    nama: "Kaos polos katun",
    jenisOpsi: "naik_harga",
    hargaBaru: 33000,
    isiPaketBaru: 1,
    judul: "Naikkan harga kaos polos katun",
    alasan: "Dengan harga lama, tiap pesanan rugi Rp250. Naik Rp3.000 membuat produk ini untung lagi.",
    opsi: [
      { jenisOpsi: "naik_harga", tersedia: true, hargaBaru: 33000, isiPaketBaru: 1, untungBaru: 2300, catatan: "Harga naik ke Rp33.000" },
      { jenisOpsi: "paket", tersedia: true, hargaBaru: 90000, isiPaketBaru: 3, untungBaru: 1750, catatan: "Paket isi 3 seharga Rp90.000" },
      ...opsiTidakTersedia(30000, -250),
    ],
  },
];

interface DataPengumumanContoh {
  teks: string;
  tglDiumumkan: string;
  tglBerlaku: string;
  dibuatPada: Waktu;
  kategori: string;
  persenLama: number;
  persenBaru: number;
  biayaTetap: number;
  untung: Record<string, [number, number]>;
  usulan: UsulanContoh[];
}

function tambahPengumumanContoh(db: Db, tokoId: number, produk: Produk[], d: DataPengumumanContoh): void {
  const bacaan = ekstrakBacaan(d.teks);
  const pengumumanId = idBaru(db, "pengumuman");
  db.pengumuman.push({
    id: pengumumanId,
    tokoId,
    marketplace: bacaan.kolom.marketplace,
    isi: d.teks,
    tglDiumumkan: d.tglDiumumkan,
    tglBerlaku: d.tglBerlaku,
    status: "dihitung",
    sorotan: bacaan.sorotan,
    dibuatPada: d.dibuatPada,
  });

  const tarif = {
    id: idBaru(db, "tarif"),
    pengumumanId,
    kategori: d.kategori,
    persenLama: d.persenLama,
    persenBaru: d.persenBaru,
    biayaTetap: d.biayaTetap,
    batasMaksimal: null,
  };
  db.tarif.push(tarif);

  const waktuDasar = new Date(d.dibuatPada).getTime();
  const menit = (n: number) => new Date(waktuDasar + n * 60_000).toISOString();

  const analisisId = idBaru(db, "analisis");
  db.analisis.push({ id: analisisId, tokoId, pengumumanId, status: "selesai", dibuatPada: menit(5) });

  const terdampak = produk.filter((p) => p.kategori === d.kategori);
  const dampak = terdampak.map((p) => {
    const [untungLama, untungBaru] = d.untung[p.nama];
    return { produkId: p.id, nama: p.nama, untungLama, untungBaru, rugi: untungBaru < 0 };
  });
  const jumlahRugi = dampak.filter((x) => x.rugi).length;

  const usulan: UsulanHarga[] = d.usulan.map((u) => {
    const p = terdampak.find((x) => x.nama === u.nama)!;
    return {
      id: idBaru(db, "usulan"),
      analisisId,
      produkId: p.id,
      jenisOpsi: u.jenisOpsi,
      judul: u.judul,
      alasan: u.alasan,
      hargaLama: p.harga,
      hargaBaru: u.hargaBaru,
      isiPaketLama: p.isiPaket,
      isiPaketBaru: u.isiPaketBaru,
      status: "menunggu",
      dibuatPada: menit(6),
    };
  });
  db.usulan.push(...usulan);

  const perProduk = d.usulan.map((u) => {
    const x = dampak.find((y) => y.nama === u.nama)!;
    return { produkId: x.produkId, nama: x.nama, untungBaruSekarang: x.untungBaru, opsi: u.opsi };
  });
  const jumlahOpsi = perProduk[0]?.opsi.length ?? 0;

  const langkah: Record<NamaFungsi, { ringkasan: string; hasil: unknown }> = {
    simpan_tarif: { ringkasan: `${d.kategori} ${d.persenLama}% ke ${d.persenBaru}%`, hasil: { tarif } },
    cek_jeda_pemberitahuan: { ringkasan: "92 hari, memenuhi tiga bulan", hasil: { hari: 92, memenuhiTigaBulan: true } },
    ambil_produk_terdampak: {
      ringkasan: `${terdampak.length} dari ${produk.length} produk`,
      hasil: { kategori: d.kategori, terdampak, totalProduk: produk.length },
    },
    hitung_dampak: {
      ringkasan: `${jumlahRugi} rugi, ${terdampak.length - jumlahRugi} masih untung`,
      hasil: { persenLama: d.persenLama, persenBaru: d.persenBaru, dampak, jumlahRugi },
    },
    bandingkan_opsi: { ringkasan: `${jumlahOpsi} pilihan dibandingkan`, hasil: { perProduk } },
    buat_usulan: { ringkasan: `${usulan.length} usulan siap`, hasil: { usulan } },
  };
  NAMA_FUNGSI.forEach((fungsi, i) => {
    const log: LogAgen = {
      id: idBaru(db, "langkah"),
      analisisId,
      urutan: i + 1,
      fungsi,
      status: "selesai",
      ringkasan: langkah[fungsi].ringkasan,
      hasil: structuredClone(langkah[fungsi].hasil),
      waktu: new Date(waktuDasar + 5 * 60_000 + (i + 1) * 2000).toISOString(),
    };
    db.langkah.push(log);
  });
}

/**
 * Mengisi toko dengan salinan lengkap data contoh (produk, penjualan, pengumuman,
 * tarif, analisis, langkah, usulan). Id baru diambil dari urutan db.
 */
export function isiDataContoh(db: Db, tokoId: number): void {
  const produk: Produk[] = PRODUK_CONTOH.map((c) => ({
    id: idBaru(db, "produk"),
    tokoId,
    nama: c.nama,
    kategori: c.kategori,
    modal: c.modal,
    harga: c.harga,
    isiPaket: 1,
    gambar: c.gambar,
    aktif: true,
  }));
  db.produk.push(...produk);

  PRODUK_CONTOH.forEach((c, i) => {
    const bagian = Math.floor(c.terjual / 3);
    const jumlah = [bagian, bagian, c.terjual - 2 * bagian];
    TANGGAL_JUAL.forEach((tanggal, j) => {
      db.penjualan.push({ id: idBaru(db, "penjualan"), produkId: produk[i].id, jumlah: jumlah[j], tanggal });
    });
  });

  // Pengumuman A mendapat id 1 walaupun dibuatPada-nya lebih baru dari pengumuman B.
  tambahPengumumanContoh(db, tokoId, produk, {
    teks: TEKS_CONTOH.lengkap,
    tglDiumumkan: "2026-10-01",
    tglBerlaku: "2027-01-01",
    dibuatPada: "2026-12-25T12:30:00.000Z",
    kategori: "Fashion",
    persenLama: 8,
    persenBaru: 15,
    biayaTetap: 1250,
    untung: UNTUNG_FASHION,
    usulan: USULAN_CONTOH,
  });
  tambahPengumumanContoh(db, tokoId, produk, {
    teks: TEKS_PENGUMUMAN_B,
    tglDiumumkan: "2026-08-01",
    tglBerlaku: "2026-11-01",
    dibuatPada: "2026-08-02T03:00:00.000Z",
    kategori: "Alat tulis",
    persenLama: 6,
    persenBaru: 5,
    biayaTetap: 1000,
    untung: UNTUNG_ALAT_TULIS,
    usulan: [],
  });
}

/** State awal: toko 1 dan akun demo@jagamargin.id beserta data contoh. */
export function buatDbAwal(): Db {
  const db = dbKosong();
  const tokoId = idBaru(db, "toko");
  db.toko.push({ id: tokoId, nama: "Toko Contoh", email: SEED_EMAIL });
  db.akun.push({
    id: idBaru(db, "akun"),
    tokoId,
    email: SEED_EMAIL,
    passwordHash: hashSandi(SEED_SANDI),
    namaTampil: "Pemilik toko",
    sesiNonce: nonceSesiBaru(),
  });
  isiDataContoh(db, tokoId);
  return db;
}
