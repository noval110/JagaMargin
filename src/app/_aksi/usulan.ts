"use server";

import { butuhSesi } from "@/server/auth";
import type { HasilAksi } from "@/server/services/galat";
import { setujuiUsulan, tolakUsulan, ubahPilihan } from "@/server/services/usulan";
import { pesanGalat, segarkanSemua, skemaId } from "./bantu";

async function jalankan(
  usulanId: number,
  konteks: string,
  kerja: (sesi: Awaited<ReturnType<typeof butuhSesi>>) => Promise<HasilAksi>,
): Promise<HasilAksi> {
  const sesi = await butuhSesi();
  if (!skemaId.safeParse(usulanId).success) return { ok: false, error: "Usulan tidak ditemukan." };
  try {
    const hasil = await kerja(sesi);
    if (hasil.ok) segarkanSemua();
    return hasil;
  } catch (e) {
    return { ok: false, error: pesanGalat(e, konteks) };
  }
}

/** Setujui usulan dengan harga final (bilangan bulat rupiah). Untuk "kembalikan"/"berhenti_jual" harga diabaikan. */
export async function aksiSetujui(usulanId: number, hargaFinal: number): Promise<HasilAksi> {
  return jalankan(usulanId, "Gagal menyetujui usulan", (sesi) => setujuiUsulan(sesi, usulanId, hargaFinal));
}

export async function aksiTolak(usulanId: number): Promise<HasilAksi> {
  return jalankan(usulanId, "Gagal menolak usulan", (sesi) => tolakUsulan(sesi, usulanId));
}

/** "Ubah pilihan": usulan kembali menunggu, harga produk kembali kalau tadinya disetujui. */
export async function aksiUbahPilihan(usulanId: number): Promise<HasilAksi> {
  return jalankan(usulanId, "Gagal mengubah pilihan", (sesi) => ubahPilihan(sesi, usulanId));
}
