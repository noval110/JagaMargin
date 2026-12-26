import { z } from "zod";
import type { Produk } from "@/domain/types";
import { getRepo } from "@/server/repo";
import { errorPerKolom } from "./galat";

export interface DaftarProduk {
  /** Semua produk toko, urut id naik, termasuk yang berhenti dijual (aktif = false). */
  produk: Array<Produk & { terjual: number }>;
  /** Kategori unik, urut kemunculan. */
  kategori: string[];
}

export async function listProduk(tokoId: number): Promise<DaftarProduk> {
  const repo = getRepo();
  const [produk, terjual] = await Promise.all([
    repo.produk.listByToko(tokoId),
    repo.penjualan.totalPerProduk(tokoId),
  ]);
  const kategori: string[] = [];
  for (const p of produk) if (!kategori.includes(p.kategori)) kategori.push(p.kategori);
  return { produk: produk.map((p) => ({ ...p, terjual: terjual[p.id] ?? 0 })), kategori };
}

const MAKS_RUPIAH = 1_000_000_000;

const rupiah = (nama: string) =>
  z
    .number({ error: `${nama} wajib diisi.` })
    .int(`${nama} harus bilangan bulat rupiah.`)
    .min(1, `${nama} harus lebih dari 0.`)
    .max(MAKS_RUPIAH, `${nama} terlalu besar.`);

export const skemaProdukBaru = z.object({
  nama: z
    .string({ error: "Nama produk wajib diisi." })
    .trim()
    .min(1, "Nama produk wajib diisi.")
    .max(80, "Nama produk maksimal 80 karakter."),
  kategori: z
    .string({ error: "Pilih kategori." })
    .trim()
    .min(1, "Pilih kategori.")
    .max(40, "Kategori maksimal 40 karakter."),
  harga: rupiah("Harga jual"),
  modal: rupiah("Modal"),
});

export type InputProdukBaru = z.input<typeof skemaProdukBaru>;

export type HasilTambahProduk =
  | { ok: true; produk: Produk }
  | { ok: false; errorKolom: Partial<Record<keyof InputProdukBaru, string>> };

export async function tambahProduk(tokoId: number, input: InputProdukBaru): Promise<HasilTambahProduk> {
  const hasil = skemaProdukBaru.safeParse(input);
  if (!hasil.success) return { ok: false, errorKolom: errorPerKolom(hasil.error) };
  const produk = await getRepo().produk.tambah({ tokoId, ...hasil.data });
  return { ok: true, produk };
}
