"use server";

import { revalidatePath } from "next/cache";
import { butuhSesi } from "@/server/auth";
import type { HasilAksi } from "@/server/services/galat";
import { ajukanHargaLama } from "@/server/services/toko";
import { pesanGalat, skemaId } from "./bantu";

/** Tautan "Ajukan harga lama" di riwayat: membuat usulan "kembalikan" yang menunggu persetujuan. */
export async function aksiAjukanHargaLama(riwayatId: number): Promise<HasilAksi> {
  const sesi = await butuhSesi();
  if (!skemaId.safeParse(riwayatId).success) return { ok: false, error: "Riwayat tidak ditemukan." };
  try {
    const hasil = await ajukanHargaLama(sesi.tokoId, riwayatId);
    if (!hasil.ok) return { ok: false, error: hasil.error };
  } catch (e) {
    return { ok: false, error: pesanGalat(e, "Gagal mengajukan harga lama") };
  }
  revalidatePath("/toko");
  revalidatePath("/usulan");
  return { ok: true };
}
