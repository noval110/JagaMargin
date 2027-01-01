import type { Produk, Tanggal } from "@/domain/types";
import { getRepo } from "@/server/repo";
import {
  analisisAcuan,
  batang,
  infoBerlaku,
  pasanganTarif,
  produkTerdampak,
  samaKategori,
  tarifAnalisis,
} from "./bersama";
import { TidakDitemukan, type HasilAksi } from "./galat";

export interface KartuToko {
  produk: Produk;
  /** Harga sebelum persetujuan; hanya ada kalau baru = true. */
  hargaLama?: number;
  /** true kalau harga sekarang hasil persetujuan atas usulan analisis acuan. */
  baru: boolean;
  /** true kalau produk berhenti dijual lewat persetujuan usulan analisis acuan (label "Berhenti dijual"). */
  berhentiJual: boolean;
}

export interface BarisRiwayat {
  id: number;
  produk: Produk;
  hargaLama: number;
  hargaBaru: number;
  isiPaketLama: number;
  isiPaketBaru: number;
  /** Nama tampil yang memutuskan. */
  oleh: string;
  waktu: string;
  /** "pembatalan" = baris pembalikan dari "Ubah pilihan". */
  jenis: "perubahan" | "pembatalan";
  /** true kalau tautan "Ajukan harga lama" boleh tampil. */
  bisaDiajukan: boolean;
  /** true kalau sudah ada usulan kembalikan yang menunggu untuk baris ini ("Menunggu persetujuan"). */
  menunggu: boolean;
}

export interface DataToko {
  /** Jumlah kartu dengan baru = true. */
  jumlahBerubah: number;
  kategori: string | null;
  tglBerlaku: Tanggal | null;
  sudahBerlaku: boolean;
  /**
   * Produk aktif kategori analisis acuan, ditambah produk kategori itu yang berhenti dijual lewat
   * persetujuan usulan analisis acuan. Kosong kalau belum ada analisis selesai.
   */
  kartu: KartuToko[];
  /** Produk aktif kategori itu yang masih rugi dengan tarif baru. rugi bernilai positif. */
  masihRugi: Array<{ produk: Produk; harga: number; rugi: number }>;
  /** Urut terbaru dulu. */
  riwayat: BarisRiwayat[];
}

type BarisRiwayatRepo = Awaited<ReturnType<ReturnType<typeof getRepo>["riwayat"]["listByToko"]>>[number];

/**
 * Aturan "Ajukan harga lama": baris perubahan (bukan pembatalan), riwayat terakhir produk itu,
 * dan harga serta isi paket produk sekarang sama dengan hasil baris itu.
 */
function bisaDiajukanDari(r: BarisRiwayatRepo, produk: Produk, riwayatTerakhirId: number | undefined): boolean {
  return (
    r.persetujuan.keputusan === "setuju" &&
    riwayatTerakhirId === r.id &&
    produk.harga === r.hargaBaru &&
    produk.isiPaket === r.isiPaketBaru
  );
}

export async function getToko(tokoId: number): Promise<DataToko> {
  const repo = getRepo();
  const [acuan, semuaProduk, riwayatRepo, semuaUsulan] = await Promise.all([
    analisisAcuan(repo, tokoId),
    repo.produk.listByToko(tokoId),
    repo.riwayat.listByToko(tokoId),
    repo.usulan.listByToko(tokoId),
  ]);

  const kembalikanMenunggu = new Set(
    semuaUsulan.filter((u) => u.jenisOpsi === "kembalikan" && u.status === "menunggu").map((u) => u.produkId),
  );
  const riwayatTerakhir = new Map<number, number>();
  for (const r of riwayatRepo) if (!riwayatTerakhir.has(r.produkId)) riwayatTerakhir.set(r.produkId, r.id);

  const riwayat: BarisRiwayat[] = [];
  for (const r of riwayatRepo) {
    const produk = semuaProduk.find((p) => p.id === r.produkId);
    if (!produk) continue;
    const jenis = r.persetujuan.keputusan === "setuju" ? "perubahan" : "pembatalan";
    const terakhir = riwayatTerakhir.get(r.produkId) === r.id;
    const menunggu = terakhir && kembalikanMenunggu.has(r.produkId);
    riwayat.push({
      id: r.id,
      produk,
      hargaLama: r.hargaLama,
      hargaBaru: r.hargaBaru,
      isiPaketLama: r.isiPaketLama,
      isiPaketBaru: r.isiPaketBaru,
      oleh: r.persetujuan.oleh,
      waktu: r.waktu,
      jenis,
      menunggu,
      bisaDiajukan: !menunggu && bisaDiajukanDari(r, produk, riwayatTerakhir.get(r.produkId)),
    });
  }

  if (!acuan) {
    return { jumlahBerubah: 0, kategori: null, tglBerlaku: null, sudahBerlaku: false, kartu: [], masihRugi: [], riwayat };
  }

  const tarif = await tarifAnalisis(repo, acuan.analisis);
  const pasangan = pasanganTarif(tarif);
  const terdampak = tarif ? produkTerdampak(semuaProduk, tarif.kategori) : [];

  // Persetujuan yang masih berlaku = riwayat terakhir produk ini berasal dari usulan analisis acuan yang masih disetujui.
  const persetujuanBerlaku = (produk: Produk) => {
    const r = riwayatRepo.find((x) => x.produkId === produk.id);
    return r &&
      r.persetujuan.keputusan === "setuju" &&
      r.usulan.analisisId === acuan.analisis.id &&
      r.usulan.status === "disetujui" &&
      produk.harga === r.hargaBaru
      ? r
      : null;
  };
  const kartu: KartuToko[] = [];
  for (const produk of tarif ? semuaProduk.filter((p) => samaKategori(p.kategori, tarif.kategori)) : []) {
    const r = persetujuanBerlaku(produk);
    const berhentiJual = !produk.aktif && r?.usulan.jenisOpsi === "berhenti_jual";
    if (!produk.aktif && !berhentiJual) continue;
    kartu.push(r ? { produk, hargaLama: r.hargaLama, baru: true, berhentiJual } : { produk, baru: false, berhentiJual });
  }

  const masihRugi = pasangan
    ? terdampak
        .map((produk) => ({ produk, harga: produk.harga, untung: batang(produk, pasangan.baru).untung }))
        .filter((x) => x.untung < 0)
        .map(({ produk, harga, untung }) => ({ produk, harga, rugi: -untung }))
    : [];

  return {
    jumlahBerubah: kartu.filter((k) => k.baru).length,
    kategori: tarif?.kategori ?? null,
    tglBerlaku: acuan.pengumuman.tglBerlaku,
    sudahBerlaku: infoBerlaku(acuan.pengumuman.tglBerlaku).sudahBerlaku,
    kartu,
    masihRugi,
    riwayat,
  };
}

/** Membuat usulan "kembalikan" dari satu baris riwayat. Harga belum berubah sampai usulan disetujui. */
export async function ajukanHargaLama(tokoId: number, riwayatId: number): Promise<HasilAksi & { usulanId?: number }> {
  const repo = getRepo();
  const semuaRiwayat = await repo.riwayat.listByToko(tokoId);
  const r = semuaRiwayat.find((x) => x.id === riwayatId);
  if (!r) throw new TidakDitemukan();
  if (r.persetujuan.keputusan !== "setuju") {
    return { ok: false, error: "Baris pembatalan tidak bisa diajukan lagi." };
  }
  const produk = await repo.produk.get(r.produkId);
  if (!produk || produk.tokoId !== tokoId) throw new TidakDitemukan();
  // Urut terbaru dulu, jadi baris pertama produk ini = riwayat terakhirnya.
  const terakhirId = semuaRiwayat.find((x) => x.produkId === produk.id)?.id;
  if (!bisaDiajukanDari(r, produk, terakhirId)) {
    return { ok: false, error: "Harga produk sudah berubah lagi sesudah perubahan ini." };
  }
  const pesanMenunggu = "Harga lama produk ini sudah diajukan dan menunggu persetujuan.";
  const adaMenunggu = async () =>
    (await repo.usulan.listByToko(tokoId)).some(
      (u) => u.produkId === produk.id && u.jenisOpsi === "kembalikan" && u.status === "menunggu",
    );
  if (await adaMenunggu()) return { ok: false, error: pesanMenunggu };

  // Repo menolak usulan kembalikan kedua yang menunggu untuk produk yang sama (dua klik bersamaan).
  let usulan;
  try {
    usulan = await repo.usulan.tambah({
      analisisId: null,
      produkId: produk.id,
      jenisOpsi: "kembalikan",
      judul: `Kembalikan harga ${produk.nama.toLowerCase()}`,
      alasan: "Diajukan dari riwayat harga.",
      hargaLama: produk.harga,
      hargaBaru: r.hargaLama,
      isiPaketLama: produk.isiPaket,
      isiPaketBaru: r.isiPaketLama,
    });
  } catch (e) {
    if (await adaMenunggu()) return { ok: false, error: pesanMenunggu };
    throw e;
  }
  return { ok: true, usulanId: usulan.id };
}
