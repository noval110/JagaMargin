// Kontrak akses data JagaMargin.
// Backend hanya memakai interface ini. Implementasi in-memory ada di ./memory,
// implementasi database dibuat tim database dan didaftarkan di ./index.ts.
// Penjelasan lengkap: docs/kontrak-data.md.

import type {
  Akun,
  Analisis,
  JenisOpsi,
  LogAgen,
  NamaFungsi,
  PengumumanBiaya,
  Persetujuan,
  Produk,
  RiwayatHarga,
  Rupiah,
  StatusAnalisis,
  StatusLangkah,
  StatusPengumuman,
  TarifBiaya,
  Toko,
  UsulanHarga,
  Waktu,
} from "@/domain/types";

export type ProdukBaru = Omit<Produk, "id" | "aktif" | "isiPaket" | "gambar"> & {
  gambar?: string | null;
};

export type PengumumanBaru = Omit<PengumumanBiaya, "id" | "dibuatPada" | "status">;

export type TarifBaru = Omit<TarifBiaya, "id" | "pengumumanId">;

export type UsulanBaru = Omit<UsulanHarga, "id" | "status" | "dibuatPada">;

export interface PatchLangkah {
  status: StatusLangkah;
  ringkasan?: string | null;
  hasil?: unknown;
}

export interface HasilPersetujuan {
  persetujuan: Persetujuan;
  riwayat: RiwayatHarga;
  produk: Produk;
}

/**
 * Dilempar keputusan.setujui kalau harga atau isi paket produk sekarang sudah berbeda dari
 * usulan.hargaLama / usulan.isiPaketLama (usulan basi). Implementasi lain wajib melempar kelas ini
 * supaya service bisa menampilkan pesan yang tepat.
 */
export class UsulanBasi extends Error {
  constructor(usulanId: number) {
    super(`Harga produk usulan ${usulanId} sudah berubah sejak usulan dibuat`);
    this.name = "UsulanBasi";
  }
}

export function isUsulanBasi(e: unknown): e is UsulanBasi {
  return e instanceof UsulanBasi;
}

export interface Repo {
  akun: {
    cariByEmail(email: string): Promise<Akun | null>;
    get(id: number): Promise<Akun | null>;
  };

  toko: {
    get(id: number): Promise<Toko | null>;
  };

  produk: {
    /** Semua produk toko, urut id naik. Termasuk yang tidak aktif. */
    listByToko(tokoId: number): Promise<Produk[]>;
    get(id: number): Promise<Produk | null>;
    tambah(data: ProdukBaru): Promise<Produk>;
  };

  penjualan: {
    /** Total barang terjual per produk toko: { [produkId]: jumlah }. */
    totalPerProduk(tokoId: number): Promise<Record<number, number>>;
  };

  pengumuman: {
    /** Urut dari yang terbaru. */
    listByToko(tokoId: number): Promise<PengumumanBiaya[]>;
    get(id: number): Promise<PengumumanBiaya | null>;
    tambah(data: PengumumanBaru): Promise<PengumumanBiaya>;
    update(
      id: number,
      patch: Partial<Pick<PengumumanBiaya, "marketplace" | "tglDiumumkan" | "tglBerlaku">> & {
        status?: StatusPengumuman;
      },
    ): Promise<PengumumanBiaya>;
  };

  tarif: {
    listByPengumuman(pengumumanId: number): Promise<TarifBiaya[]>;
    /** Mengganti semua tarif pengumuman dengan daftar baru. */
    simpan(pengumumanId: number, daftar: TarifBaru[]): Promise<TarifBiaya[]>;
  };

  analisis: {
    get(id: number): Promise<Analisis | null>;
    /** Analisis terbaru untuk pengumuman, atau null. */
    terbaruByPengumuman(pengumumanId: number): Promise<Analisis | null>;
    /** Membuat analisis berstatus "berjalan" beserta 6 langkah berstatus "menunggu". */
    tambah(tokoId: number, pengumumanId: number): Promise<Analisis>;
    updateStatus(id: number, status: StatusAnalisis): Promise<Analisis>;
  };

  langkah: {
    /** Selalu 6 langkah, urut 1 sampai 6. */
    listByAnalisis(analisisId: number): Promise<LogAgen[]>;
    update(analisisId: number, fungsi: NamaFungsi, patch: PatchLangkah): Promise<LogAgen>;
  };

  usulan: {
    get(id: number): Promise<UsulanHarga | null>;
    listByAnalisis(analisisId: number): Promise<UsulanHarga[]>;
    /** Semua usulan untuk produk milik toko, urut dari yang terbaru. */
    listByToko(tokoId: number): Promise<UsulanHarga[]>;
    /**
     * Gagal kalau jenisOpsi "kembalikan" dan produk itu sudah punya usulan "kembalikan" yang
     * menunggu (paling banyak satu per produk; di database: unique index parsial).
     */
    tambah(data: UsulanBaru): Promise<UsulanHarga>;
    /** Menghapus usulan berstatus "menunggu" milik analisis (dipakai saat hitungan diulang). */
    hapusMenungguByAnalisis(analisisId: number): Promise<void>;
  };

  keputusan: {
    /**
     * ATOMIK, satu transaksi:
     * 1. usulan.status = "disetujui" (usulan.hargaBaru TIDAK diubah: tetap angka usulan AI;
     *    harga final ada di PERSETUJUAN.hargaFinal)
     * 2. tambah PERSETUJUAN (keputusan "setuju")
     * 3. produk.harga = hargaFinal, produk.isiPaket = usulan.isiPaketBaru,
     *    produk.aktif = false kalau jenisOpsi "berhenti_jual"
     * 4. tambah RIWAYAT_HARGA (harga dan isi paket lama ke baru)
     * Gagal (dan tidak mengubah apa pun) kalau usulan tidak berstatus "menunggu", atau melempar
     * UsulanBasi kalau produk.harga !== usulan.hargaLama atau produk.isiPaket !== usulan.isiPaketLama.
     */
    setujui(input: { usulanId: number; hargaFinal: Rupiah; oleh: string; waktu: Waktu }): Promise<HasilPersetujuan>;
    /** usulan.status = "ditolak" dan tambah PERSETUJUAN (keputusan "tolak"). Harga tidak berubah. */
    tolak(input: { usulanId: number; oleh: string; waktu: Waktu }): Promise<Persetujuan>;
    /**
     * "Ubah pilihan". ATOMIK:
     * - usulan "ditolak": status kembali "menunggu" (gagal kalau usulan "kembalikan" dan produk
     *   itu sudah punya usulan "kembalikan" lain yang menunggu).
     * - usulan "disetujui": status kembali "menunggu", produk kembali ke harga, isi paket
     *   dan status aktif sebelum persetujuan, dan tambah RIWAYAT_HARGA pembalikannya.
     * Gagal kalau produk sudah berubah lagi sesudah persetujuan itu.
     */
    batalkan(input: { usulanId: number; oleh: string; waktu: Waktu }): Promise<UsulanHarga>;
  };

  riwayat: {
    /** Riwayat harga produk toko, urut dari yang terbaru, beserta persetujuannya. */
    listByToko(tokoId: number): Promise<Array<RiwayatHarga & { persetujuan: Persetujuan; usulan: UsulanHarga }>>;
  };

  demo: {
    /**
     * Membuat toko demo baru berisi data contoh (salinan seed) beserta akunnya.
     * Tiap pengunjung "Coba demo" mendapat toko sendiri.
     */
    buatTokoDemo(): Promise<{ akun: Akun; toko: Toko }>;
  };
}

export type { JenisOpsi };
