// Hitungan tanggal kalender. Semua lewat UTC supaya zona waktu mesin tidak berpengaruh.

import { hariIniWIB } from "./format";
import type { Tanggal } from "./types";

const SEHARI = 86_400_000;

function urai(t: Tanggal): [number, number, number] {
  const [y, m, d] = t.split("-").map(Number);
  return [y, m, d];
}

function keMs(t: Tanggal): number {
  const [y, m, d] = urai(t);
  return Date.UTC(y, m - 1, d);
}

function selisihHari(dari: Tanggal, ke: Tanggal): number {
  return Math.round((keMs(ke) - keMs(dari)) / SEHARI);
}

/** Tanggal + n bulan kalender; kalau tanggalnya tidak ada di bulan tujuan, pakai hari terakhir. */
function tambahBulan(t: Tanggal, n: number): number {
  const [y, m, d] = urai(t);
  const hariTerakhir = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return Date.UTC(y, m - 1 + n, Math.min(d, hariTerakhir));
}

export function jedaPemberitahuan(
  diumumkan: Tanggal,
  berlaku: Tanggal,
): { hari: number; memenuhiTigaBulan: boolean } {
  return {
    hari: selisihHari(diumumkan, berlaku),
    memenuhiTigaBulan: keMs(berlaku) >= tambahBulan(diumumkan, 3),
  };
}

/** Hari dari hari ini (WIB) ke tanggal berlaku; negatif kalau sudah lewat. */
export function sisaHari(berlaku: Tanggal, sekarang: Date = new Date()): number {
  return selisihHari(hariIniWIB(sekarang), berlaku);
}
