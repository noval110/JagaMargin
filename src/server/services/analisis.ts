import type { Analisis, LogAgen, NamaFungsi, Produk, Tanggal, TarifHitung } from "@/domain/types";
import type { HasilAmbilProduk } from "@/server/ai/contract";
import { getAI } from "@/server/ai";
import { getRepo } from "@/server/repo";
import { buatAlatAgen } from "@/server/tools/alat";
import {
  analisisMilik,
  batang,
  pasanganTarif,
  pengumumanMilik,
  produkTerdampak,
  tarifAnalisis,
  type Batang,
} from "./bersama";
import type { HasilAksi, Penjadwal } from "./galat";

export interface ProdukAnalisis {
  produk: Produk;
  /** null kalau tarif belum lengkap. */
  batangLama: Batang | null;
  batangBaru: Batang | null;
}

export interface DetailAnalisis {
  analisis: Analisis;
  pengumumanId: number;
  /** Selalu 6 langkah, urut 1 sampai 6. */
  langkah: LogAgen[];
  kategori: string | null;
  tarifLama: TarifHitung | null;
  tarifBaru: TarifHitung | null;
  tglBerlaku: Tanggal | null;
  /** Produk terdampak: hasil langkah 3 kalau sudah selesai, kalau belum produk aktif kategori tarif. */
  produk: ProdukAnalisis[];
  jumlahUsulan: number;
  /** Urutan (1–6) langkah yang gagal, atau null. */
  langkahGagal: number | null;
}

export async function getAnalisis(tokoId: number, analisisId: number): Promise<DetailAnalisis> {
  const repo = getRepo();
  const analisis = await analisisMilik(repo, tokoId, analisisId);
  const [pengumuman, langkah, usulan] = await Promise.all([
    pengumumanMilik(repo, tokoId, analisis.pengumumanId),
    repo.langkah.listByAnalisis(analisisId),
    repo.usulan.listByAnalisis(analisisId),
  ]);
  const tarif = await tarifAnalisis(repo, analisis, langkah);
  const pasangan = pasanganTarif(tarif);

  const ambil = langkah.find((l) => l.fungsi === "ambil_produk_terdampak");
  const daftarProduk =
    ambil?.status === "selesai"
      ? (ambil.hasil as HasilAmbilProduk).terdampak
      : tarif?.kategori
        ? produkTerdampak(await repo.produk.listByToko(tokoId), tarif.kategori)
        : [];

  return {
    analisis,
    pengumumanId: analisis.pengumumanId,
    langkah,
    kategori: tarif?.kategori ?? null,
    tarifLama: pasangan?.lama ?? null,
    tarifBaru: pasangan?.baru ?? null,
    tglBerlaku: pengumuman.tglBerlaku,
    produk: daftarProduk.map((produk) => ({
      produk,
      batangLama: pasangan ? batang(produk, pasangan.lama) : null,
      batangBaru: pasangan ? batang(produk, pasangan.baru) : null,
    })),
    jumlahUsulan: usulan.length,
    langkahGagal: langkah.find((l) => l.status === "gagal")?.urutan ?? null,
  };
}

/** Analisis terbaru untuk pengumuman milik toko, atau null. */
export async function analisisTerbaru(tokoId: number, pengumumanId: number): Promise<Analisis | null> {
  const repo = getRepo();
  await pengumumanMilik(repo, tokoId, pengumumanId);
  return repo.analisis.terbaruByPengumuman(pengumumanId);
}

/**
 * Mengulang analisis yang gagal dari langkah yang gagal. Langkah sebelumnya tidak diulang.
 * `jadwalkan` menjalankan agen di latar (action memberi after()); tanpa itu agen tidak dijalankan
 * dan pemanggil harus memanggil jalankanAnalisis sendiri.
 */
export async function cobaLagi(tokoId: number, analisisId: number, jadwalkan?: Penjadwal): Promise<HasilAksi> {
  const repo = getRepo();
  const analisis = await analisisMilik(repo, tokoId, analisisId);
  if (analisis.status !== "gagal") return { ok: false, error: "Hitungan ini tidak sedang berhenti." };
  for (const l of await repo.langkah.listByAnalisis(analisisId)) {
    if (l.status === "gagal" || l.status === "berjalan") {
      await repo.langkah.update(analisisId, l.fungsi, { status: "menunggu", ringkasan: null, hasil: null });
    }
  }
  await repo.analisis.updateStatus(analisisId, "berjalan");
  jadwalkan?.(() => jalankanAnalisis(analisisId));
  return { ok: true };
}

declare global {
  var __jagamarginAnalisisBerjalan: Set<number> | undefined;
}

function sedangBerjalan(): Set<number> {
  globalThis.__jagamarginAnalisisBerjalan ??= new Set();
  return globalThis.__jagamarginAnalisisBerjalan;
}

/**
 * Menjalankan agen untuk analisis berstatus "berjalan", mulai dari langkah pertama yang belum selesai.
 * Tidak pernah melempar: dipanggil di latar, jadi semua error dicatat sebagai langkah "gagal".
 */
export async function jalankanAnalisis(analisisId: number): Promise<void> {
  const berjalan = sedangBerjalan();
  if (berjalan.has(analisisId)) return;
  berjalan.add(analisisId);
  const repo = getRepo();
  try {
    const analisis = await repo.analisis.get(analisisId);
    if (!analisis || analisis.status !== "berjalan") return;

    const selesai: Partial<Record<NamaFungsi, unknown>> = {};
    for (const l of await repo.langkah.listByAnalisis(analisisId)) {
      if (l.status === "selesai") selesai[l.fungsi] = l.hasil;
    }
    const alat = buatAlatAgen({ repo, tokoId: analisis.tokoId, analisisId, pengumumanId: analisis.pengumumanId });
    await getAI().jalankanAgen({ analisisId, selesai }, alat);

    const belum = (await repo.langkah.listByAnalisis(analisisId)).find((l) => l.status !== "selesai");
    if (belum) throw new Error(`Agen berhenti sebelum ${belum.fungsi} selesai`);
    await repo.analisis.updateStatus(analisisId, "selesai");
    await repo.pengumuman.update(analisis.pengumumanId, { status: "dihitung" });
  } catch (e) {
    console.error(`Analisis ${analisisId} gagal:`, e);
    await tandaiGagal(analisisId);
  } finally {
    berjalan.delete(analisisId);
  }
}

async function tandaiGagal(analisisId: number): Promise<void> {
  const repo = getRepo();
  try {
    const langkah = await repo.langkah.listByAnalisis(analisisId);
    const target = langkah.find((l) => l.status === "berjalan") ?? langkah.find((l) => l.status !== "selesai");
    if (target) await repo.langkah.update(analisisId, target.fungsi, { status: "gagal", ringkasan: "Gagal" });
    await repo.analisis.updateStatus(analisisId, "gagal");
  } catch (e) {
    console.error(`Analisis ${analisisId} tidak bisa ditandai gagal:`, e);
  }
}
