// Tipe data bersama JagaMargin.
// Nama entitas mengikuti ERD di README. Uang selalu bilangan bulat rupiah.
// Tanggal kalender ditulis "YYYY-MM-DD"; waktu kejadian ditulis ISO 8601 lengkap.

export type Rupiah = number;
/** Persen sebagai angka biasa: 8 berarti 8%. Boleh pecahan, misalnya 2.5. */
export type Persen = number;
/** Tanggal kalender "YYYY-MM-DD". */
export type Tanggal = string;
/** Waktu kejadian ISO 8601, misalnya "2026-12-25T12:42:00.000Z". */
export type Waktu = string;

export interface Toko {
  id: number;
  nama: string;
  email: string;
}

/** Akun login. Satu akun memegang satu toko. */
export interface Akun {
  id: number;
  tokoId: number;
  email: string;
  passwordHash: string;
  /** Nama yang tampil di riwayat, misalnya "Pemilik toko". */
  namaTampil: string;
  /**
   * String acak yang dibuat sekali saat akun dibuat dan ikut di token sesi. Id akun bisa dipakai
   * ulang (misalnya repo in-memory sesudah restart), jadi token lama tidak boleh cocok dengan akun baru.
   */
  sesiNonce: string;
}

export interface Produk {
  id: number;
  tokoId: number;
  nama: string;
  kategori: string;
  modal: Rupiah;
  harga: Rupiah;
  /** Jumlah barang per pesanan. 1 untuk produk satuan, 3 untuk paket isi 3. */
  isiPaket: number;
  /** Kunci ikon produk, misalnya "celana". null kalau tidak ada. */
  gambar: string | null;
  /** false kalau seller menyetujui opsi berhenti jual. */
  aktif: boolean;
}

export interface Penjualan {
  id: number;
  produkId: number;
  jumlah: number;
  tanggal: Tanggal;
}

export type StatusPengumuman = "dibaca" | "diperiksa" | "dihitung";

export interface PengumumanBiaya {
  id: number;
  tokoId: number;
  marketplace: string | null;
  isi: string;
  tglDiumumkan: Tanggal | null;
  tglBerlaku: Tanggal | null;
  status: StatusPengumuman;
  /** Bagian teks yang dipakai AI saat membaca, untuk diberi warna kuning di layar periksa. */
  sorotan: Sorotan[];
  dibuatPada: Waktu;
}

export interface TarifBiaya {
  id: number;
  pengumumanId: number;
  kategori: string;
  persenLama: Persen | null;
  persenBaru: Persen | null;
  /** Biaya proses per pesanan. */
  biayaTetap: Rupiah | null;
  /** Batas potongan per pesanan. null kalau pengumuman tidak menyebutkan. */
  batasMaksimal: Rupiah | null;
}

/** Tarif yang dipakai rumus untung. */
export interface TarifHitung {
  persen: Persen;
  biayaTetap: Rupiah;
  batasMaksimal: Rupiah | null;
}

export type StatusAnalisis = "berjalan" | "selesai" | "gagal";

export interface Analisis {
  id: number;
  tokoId: number;
  pengumumanId: number;
  status: StatusAnalisis;
  dibuatPada: Waktu;
}

export const NAMA_FUNGSI = [
  "simpan_tarif",
  "cek_jeda_pemberitahuan",
  "ambil_produk_terdampak",
  "hitung_dampak",
  "bandingkan_opsi",
  "buat_usulan",
] as const;
export type NamaFungsi = (typeof NAMA_FUNGSI)[number];

export type StatusLangkah = "menunggu" | "berjalan" | "selesai" | "gagal";

/** Satu langkah kerja agen. Tabel LOG_AGEN di ERD. */
export interface LogAgen {
  id: number;
  analisisId: number;
  /** 1 sampai 6, sesuai urutan NAMA_FUNGSI. */
  urutan: number;
  fungsi: NamaFungsi;
  status: StatusLangkah;
  /** Ringkasan pendek untuk layar, misalnya "Fashion 8% ke 15%". */
  ringkasan: string | null;
  /** Hasil lengkap fungsi dalam bentuk JSON. */
  hasil: unknown;
  waktu: Waktu;
}

export type JenisOpsi =
  | "naik_harga"
  | "paket"
  | "kurangi_promo"
  | "berhenti_jual"
  | "kembalikan";

export type StatusUsulan = "menunggu" | "disetujui" | "ditolak";

export interface UsulanHarga {
  id: number;
  /** null untuk usulan "kembalikan harga lama" yang diajukan dari riwayat. */
  analisisId: number | null;
  produkId: number;
  jenisOpsi: JenisOpsi;
  /** Judul kartu, misalnya "Naikkan harga celana chino". */
  judul: string;
  alasan: string;
  hargaLama: Rupiah;
  hargaBaru: Rupiah;
  isiPaketLama: number;
  isiPaketBaru: number;
  status: StatusUsulan;
  dibuatPada: Waktu;
}

export type Keputusan = "setuju" | "tolak";

export interface Persetujuan {
  id: number;
  usulanId: number;
  keputusan: Keputusan;
  hargaFinal: Rupiah;
  /** Nama tampil akun yang memutuskan. */
  oleh: string;
  waktu: Waktu;
}

export interface RiwayatHarga {
  id: number;
  persetujuanId: number;
  produkId: number;
  hargaLama: Rupiah;
  hargaBaru: Rupiah;
  isiPaketLama: number;
  isiPaketBaru: number;
  waktu: Waktu;
}

/** Kolom hasil bacaan AI. Kolom yang tidak disebut pengumuman bernilai null. */
export interface KolomBacaan {
  marketplace: string | null;
  kategori: string | null;
  persenLama: Persen | null;
  persenBaru: Persen | null;
  tglDiumumkan: Tanggal | null;
  tglBerlaku: Tanggal | null;
  biayaTetap: Rupiah | null;
  batasMaksimal: Rupiah | null;
}

/** Potongan teks asli yang dipakai AI, untuk diberi warna kuning. */
export interface Sorotan {
  /** Indeks karakter awal di teks pengumuman (inklusif). */
  mulai: number;
  /** Indeks karakter akhir (eksklusif). */
  selesai: number;
  kolom: keyof KolomBacaan;
}

export interface HasilBacaan {
  /** true kalau teks tidak memuat tarif atau potongan sama sekali. */
  bukanBiaya: boolean;
  /** Teks pengumuman yang dibaca (hasil ekstraksi kalau sumbernya PDF). */
  teks: string;
  kolom: KolomBacaan;
  sorotan: Sorotan[];
}

/** Satu pilihan harga untuk produk yang terdampak. Dihitung src/domain/opsi.ts. */
export interface OpsiHarga {
  jenisOpsi: Exclude<JenisOpsi, "kembalikan">;
  /** false kalau opsi tidak bisa dihitung, misalnya tidak ada data promo. */
  tersedia: boolean;
  hargaBaru: Rupiah;
  isiPaketBaru: number;
  untungBaru: Rupiah;
  catatan: string;
}
