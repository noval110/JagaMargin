import type { PengumumanBiaya, Persen, Produk, Tanggal } from "@/domain/types";
import { getRepo } from "@/server/repo";
import { getNamaToko } from "./akun";
import { batang, infoBerlaku, pasanganTarif, produkTerdampak, tarifPertama, type Batang } from "./bersama";

export interface BarisRingkasan {
  produk: Produk;
  /** Untung per pesanan dengan tarif lama (atau tarif baru kalau persen lama tidak disebut). */
  untungSekarang: number;
  batangBaru: Batang;
}

export interface Ringkasan {
  namaToko: string;
  /** Pengumuman terbaru yang tarifnya tersimpan dan lengkap; null kalau belum ada. */
  pengumuman: PengumumanBiaya | null;
  marketplace: string | null;
  kategori: string | null;
  persenLama: Persen | null;
  persenBaru: Persen | null;
  tglBerlaku: Tanggal | null;
  /** Hari dari hari ini (WIB) ke tanggal berlaku; null kalau tanggal belum diketahui. */
  sisaHari: number | null;
  sudahBerlaku: boolean;
  jumlahRugi: number;
  jumlahTerdampak: number;
  /** Jumlah produk aktif di toko. */
  totalProduk: number;
  /** Tujuan tombol banner: periksa (status dibaca/diperiksa) atau "/usulan" (dihitung). null kalau belum ada pengumuman. */
  tujuanTombol: string | null;
  baris: BarisRingkasan[];
}

export async function getRingkasan(tokoId: number): Promise<Ringkasan> {
  const repo = getRepo();
  const [namaToko, semuaProduk, daftarPengumuman] = await Promise.all([
    getNamaToko(tokoId),
    repo.produk.listByToko(tokoId),
    repo.pengumuman.listByToko(tokoId),
  ]);
  const totalProduk = semuaProduk.filter((p) => p.aktif).length;

  for (const p of daftarPengumuman) {
    const tarif = await tarifPertama(repo, p.id);
    const pasangan = pasanganTarif(tarif);
    if (!tarif || !tarif.kategori || !pasangan) continue;

    const baris = produkTerdampak(semuaProduk, tarif.kategori).map((produk) => ({
      produk,
      untungSekarang: batang(produk, pasangan.lama).untung,
      batangBaru: batang(produk, pasangan.baru),
    }));
    return {
      namaToko,
      pengumuman: p,
      marketplace: p.marketplace,
      kategori: tarif.kategori,
      persenLama: tarif.persenLama,
      persenBaru: tarif.persenBaru,
      tglBerlaku: p.tglBerlaku,
      ...infoBerlaku(p.tglBerlaku),
      jumlahRugi: baris.filter((b) => b.batangBaru.untung < 0).length,
      jumlahTerdampak: baris.length,
      totalProduk,
      tujuanTombol: p.status === "dihitung" ? "/usulan" : `/pengumuman/${p.id}/periksa`,
      baris,
    };
  }

  return {
    namaToko,
    pengumuman: null,
    marketplace: null,
    kategori: null,
    persenLama: null,
    persenBaru: null,
    tglBerlaku: null,
    sisaHari: null,
    sudahBerlaku: false,
    jumlahRugi: 0,
    jumlahTerdampak: 0,
    totalProduk,
    tujuanTombol: null,
    baris: [],
  };
}
