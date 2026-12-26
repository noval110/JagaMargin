// Pembantu untuk Server Actions. Bukan file "use server": tidak bisa dipanggil dari browser.

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isTidakDitemukan } from "@/server/services/galat";

export const teks = (v: FormDataEntryValue | null): string => (typeof v === "string" ? v : "");

/** Id dari argumen yang diikat di klien; tetap divalidasi karena bisa diubah pengguna. */
export const skemaId = z.number().int().positive();

export function pesanGalat(e: unknown, konteks: string): string {
  if (isTidakDitemukan(e)) return "Data tidak ditemukan. Muat ulang halaman.";
  console.error(`${konteks}:`, e);
  return "Terjadi kesalahan. Coba lagi sebentar lagi.";
}

/** Halaman yang angkanya berubah saat harga atau usulan berubah. */
export function segarkanSemua(): void {
  for (const p of ["/ringkasan", "/produk", "/pengumuman", "/usulan", "/toko"]) revalidatePath(p);
}
