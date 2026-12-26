// Pembantu bersama untuk service: pemeriksaan kepemilikan dan bentuk angka batang.

import { sisaHari } from "@/domain/jeda";
import type {
  Analisis,
  LogAgen,
  PengumumanBiaya,
  Produk,
  TarifBiaya,
  TarifHitung,
  UsulanHarga,
} from "@/domain/types";
import { hitungUntung, tarifDari, type ProdukHitung } from "@/domain/uang";
import type { Repo } from "@/server/repo/contract";
import { TidakDitemukan } from "./galat";

/** Angka satu BatangUntung. */
export interface Batang {
  potongan: number;
  biayaProses: number;
  untung: number;
}

export function batang(produk: ProdukHitung, tarif: TarifHitung): Batang {
  const h = hitungUntung(produk, tarif);
  return { potongan: h.potongan, biayaProses: h.biayaProses, untung: h.untung };
}

export function samaKategori(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function produkTerdampak(produk: Produk[], kategori: string): Produk[] {
  return produk.filter((p) => p.aktif && samaKategori(p.kategori, kategori));
}

/** Status tanggal berlaku. sisaHari null kalau tanggal belum diketahui. */
export function infoBerlaku(tglBerlaku: string | null): { sisaHari: number | null; sudahBerlaku: boolean } {
  if (!tglBerlaku) return { sisaHari: null, sudahBerlaku: false };
  const sisa = sisaHari(tglBerlaku);
  return { sisaHari: sisa, sudahBerlaku: sisa <= 0 };
}

export async function produkMilik(repo: Repo, tokoId: number, produkId: number): Promise<Produk> {
  const p = await repo.produk.get(produkId);
  if (!p || p.tokoId !== tokoId) throw new TidakDitemukan();
  return p;
}

export async function pengumumanMilik(repo: Repo, tokoId: number, id: number): Promise<PengumumanBiaya> {
  const p = await repo.pengumuman.get(id);
  if (!p || p.tokoId !== tokoId) throw new TidakDitemukan();
  return p;
}

export async function analisisMilik(repo: Repo, tokoId: number, id: number): Promise<Analisis> {
  const a = await repo.analisis.get(id);
  if (!a || a.tokoId !== tokoId) throw new TidakDitemukan();
  return a;
}

export async function usulanMilik(
  repo: Repo,
  tokoId: number,
  id: number,
): Promise<{ usulan: UsulanHarga; produk: Produk }> {
  const u = await repo.usulan.get(id);
  if (!u) throw new TidakDitemukan();
  const produk = await produkMilik(repo, tokoId, u.produkId);
  return { usulan: u, produk };
}

/** Tarif pertama pengumuman. Satu pengumuman saat ini memuat satu kategori. */
export async function tarifPertama(repo: Repo, pengumumanId: number): Promise<TarifBiaya | null> {
  const daftar = await repo.tarif.listByPengumuman(pengumumanId);
  return daftar[0] ?? null;
}

/**
 * Tarif yang dipakai sebuah analisis: hasil langkah simpan_tarif kalau sudah selesai
 * (supaya koreksi sesudahnya tidak mengubah hitungan lama), kalau belum tarif pengumuman.
 */
export function tarifDariLangkah(langkah: LogAgen[]): TarifBiaya | null {
  const l = langkah.find((x) => x.fungsi === "simpan_tarif");
  if (l?.status !== "selesai") return null;
  const hasil = l.hasil as { tarif?: TarifBiaya } | null;
  return hasil?.tarif ?? null;
}

export async function tarifAnalisis(repo: Repo, analisis: Analisis, langkah?: LogAgen[]): Promise<TarifBiaya | null> {
  const daftar = langkah ?? (await repo.langkah.listByAnalisis(analisis.id));
  return tarifDariLangkah(daftar) ?? (await tarifPertama(repo, analisis.pengumumanId));
}

/** Pasangan tarif lama dan baru. Kalau persen lama tidak disebut, tarif lama dianggap sama dengan tarif baru. */
export function pasanganTarif(t: TarifBiaya | null): { lama: TarifHitung; baru: TarifHitung } | null {
  if (!t) return null;
  const baru = tarifDari(t, "baru");
  if (!baru) return null;
  return { lama: tarifDari(t, "lama") ?? baru, baru };
}

/**
 * Analisis yang dipakai layar Usulan dan Toko: analisis "selesai" terbaru dari
 * pengumuman terbaru yang berstatus "dihitung".
 */
export async function analisisAcuan(
  repo: Repo,
  tokoId: number,
): Promise<{ analisis: Analisis; pengumuman: PengumumanBiaya } | null> {
  const daftar = await repo.pengumuman.listByToko(tokoId);
  for (const p of daftar) {
    if (p.status !== "dihitung") continue;
    const a = await repo.analisis.terbaruByPengumuman(p.id);
    if (a && a.status === "selesai") return { analisis: a, pengumuman: p };
  }
  return null;
}

export const sekarangISO = () => new Date().toISOString();
