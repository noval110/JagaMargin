// Kontrak AI JagaMargin.
// Backend memanggil AI lewat interface ini. AI palsu ada di ./palsu.ts,
// AI asli dibuat tim AI dan didaftarkan di ./index.ts.
// Penjelasan lengkap: docs/kontrak-ai.md.
//
// Aturan yang tidak boleh dilanggar implementasi mana pun:
// - AI tidak pernah mengubah harga. Tidak ada alat untuk itu.
// - Semua angka uang dihitung backend lewat alat. AI hanya memilih opsi dan menulis alasan.
// - Kolom yang tidak disebut pengumuman dibiarkan null. Tanggal tidak boleh ditebak.

import type {
  HasilBacaan,
  JenisOpsi,
  NamaFungsi,
  OpsiHarga,
  Persen,
  Produk,
  Rupiah,
  TarifBiaya,
  UsulanHarga,
} from "@/domain/types";

export interface InputBacaan {
  /** Teks yang ditempel seller. Salah satu dari teks atau pdf terisi. */
  teks?: string;
  pdf?: { nama: string; data: Uint8Array };
}

// ---------- Hasil tiap alat ----------

export interface HasilSimpanTarif {
  tarif: TarifBiaya;
}

export interface HasilCekJeda {
  hari: number;
  memenuhiTigaBulan: boolean;
}

export interface HasilAmbilProduk {
  kategori: string;
  terdampak: Produk[];
  totalProduk: number;
}

export interface DampakProduk {
  produkId: number;
  nama: string;
  untungLama: Rupiah;
  untungBaru: Rupiah;
  rugi: boolean;
}

export interface HasilHitungDampak {
  persenLama: Persen;
  persenBaru: Persen;
  dampak: DampakProduk[];
  jumlahRugi: number;
}

export interface HasilBandingkanOpsi {
  perProduk: Array<{ produkId: number; nama: string; untungBaruSekarang: Rupiah; opsi: OpsiHarga[] }>;
}

export interface PilihanUsulan {
  produkId: number;
  jenisOpsi: Exclude<JenisOpsi, "kembalikan">;
  /** Harus sama dengan salah satu opsi dari bandingkan_opsi, atau harga lain yang lebih menguntungkan. */
  hargaBaru: Rupiah;
  isiPaketBaru: number;
  judul: string;
  alasan: string;
}

export interface HasilBuatUsulan {
  usulan: UsulanHarga[];
}

/**
 * Enam alat yang boleh dipanggil agen. Backend sudah mengikat toko, pengumuman
 * dan analisis yang sedang berjalan, dan mencatat setiap panggilan ke LOG_AGEN.
 * Alat melempar error kalau dipanggil di luar urutan atau dengan data tidak sah.
 */
export interface AlatAgen {
  simpan_tarif(): Promise<HasilSimpanTarif>;
  cek_jeda_pemberitahuan(): Promise<HasilCekJeda>;
  ambil_produk_terdampak(): Promise<HasilAmbilProduk>;
  hitung_dampak(): Promise<HasilHitungDampak>;
  bandingkan_opsi(input: { produkIds: number[] }): Promise<HasilBandingkanOpsi>;
  buat_usulan(input: { usulan: PilihanUsulan[] }): Promise<HasilBuatUsulan>;
}

export interface KonteksAgen {
  analisisId: number;
  /** Langkah yang sudah selesai sebelumnya beserta hasilnya (untuk "coba lagi dari langkah N"). */
  selesai: Partial<Record<NamaFungsi, unknown>>;
}

export interface AI {
  /**
   * Membaca pengumuman dan mengisi 8 kolom. Tidak menyimpan apa pun.
   * Mengembalikan bukanBiaya = true kalau teks tidak memuat tarif atau potongan.
   */
  bacaPengumuman(input: InputBacaan): Promise<HasilBacaan>;

  /**
   * Menjalankan agen sampai buat_usulan selesai, lalu berhenti.
   * Agen memanggil alat yang belum selesai di konteks.selesai, sesuai urutan NAMA_FUNGSI.
   * Lempar error kalau model tidak menjawab; backend menandai langkah yang sedang berjalan "gagal".
   */
  jalankanAgen(konteks: KonteksAgen, alat: AlatAgen): Promise<void>;
}
