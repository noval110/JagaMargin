import { randomBytes } from "node:crypto";
import type {
  Akun,
  Analisis,
  LogAgen,
  PengumumanBiaya,
  Penjualan,
  Persetujuan,
  Produk,
  RiwayatHarga,
  TarifBiaya,
  Toko,
  UsulanHarga,
} from "@/domain/types";

export interface Db {
  seq: Record<NamaTabel, number>;
  toko: Toko[];
  akun: Akun[];
  produk: Produk[];
  penjualan: Penjualan[];
  pengumuman: PengumumanBiaya[];
  tarif: TarifBiaya[];
  analisis: Analisis[];
  langkah: LogAgen[];
  usulan: UsulanHarga[];
  persetujuan: Persetujuan[];
  riwayat: RiwayatHarga[];
  /**
   * Status aktif produk sebelum tiap RIWAYAT_HARGA, kunci = id riwayat.
   * RiwayatHarga tidak punya kolom aktif, padahal batalkan harus mengembalikannya.
   */
  aktifSebelum: Record<number, boolean>;
}

export type NamaTabel = Exclude<keyof Db, "seq" | "aktifSebelum">;

export function dbKosong(): Db {
  return {
    seq: {
      toko: 0,
      akun: 0,
      produk: 0,
      penjualan: 0,
      pengumuman: 0,
      tarif: 0,
      analisis: 0,
      langkah: 0,
      usulan: 0,
      persetujuan: 0,
      riwayat: 0,
    },
    toko: [],
    akun: [],
    produk: [],
    penjualan: [],
    pengumuman: [],
    tarif: [],
    analisis: [],
    langkah: [],
    usulan: [],
    persetujuan: [],
    riwayat: [],
    aktifSebelum: {},
  };
}

export function idBaru(db: Db, tabel: NamaTabel): number {
  db.seq[tabel] += 1;
  return db.seq[tabel];
}

/** Nonce sesi akun baru: acak, jadi tidak terulang walau id akun terulang. */
export function nonceSesiBaru(): string {
  return randomBytes(16).toString("hex");
}
