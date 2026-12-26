// Format tampilan uang, persen, dan tanggal untuk antarmuka berbahasa Indonesia.

import type { Persen, Rupiah, Tanggal, Waktu } from "./types";

const BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const BULAN_PENDEK = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

/** 102000 -> "102.000" */
export function formatAngka(n: number): string {
  const tanda = n < 0 ? "-" : "";
  return tanda + Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

/** 1850 -> "Rp1.850". Negatif -> "-Rp250". */
export function formatRupiah(n: Rupiah): string {
  return (n < 0 ? "-" : "") + "Rp" + formatAngka(Math.abs(n));
}

/** 4150 -> "untung Rp4.150", -2500 -> "rugi Rp2.500", 0 -> "untung Rp0". */
export function formatUntung(n: Rupiah): string {
  return n < 0 ? `rugi ${formatRupiah(-n)}` : `untung ${formatRupiah(n)}`;
}

/** 8 -> "8%", 2.5 -> "2,5%" */
export function formatPersen(p: Persen): string {
  return p.toString().replace(".", ",") + "%";
}

/** "2027-01-01" -> "1 Januari 2027" */
export function formatTanggal(t: Tanggal): string {
  const [y, m, d] = t.split("-").map(Number);
  return `${d} ${BULAN[m - 1]} ${y}`;
}

/** "2027-01-01" -> "1 Januari" */
export function formatTanggalTanpaTahun(t: Tanggal): string {
  const [, m, d] = t.split("-").map(Number);
  return `${d} ${BULAN[m - 1]}`;
}

/** Waktu ISO -> "25 Des 19.42" dalam WIB (UTC+7, tanpa musim panas). */
export function formatWaktuRiwayat(w: Waktu): string {
  const wib = new Date(new Date(w).getTime() + 7 * 3600 * 1000);
  const jam = wib.getUTCHours().toString().padStart(2, "0");
  const menit = wib.getUTCMinutes().toString().padStart(2, "0");
  return `${wib.getUTCDate()} ${BULAN_PENDEK[wib.getUTCMonth()]} ${jam}.${menit}`;
}

/** Tanggal hari ini di WIB, "YYYY-MM-DD". */
export function hariIniWIB(sekarang: Date = new Date()): Tanggal {
  return new Date(sekarang.getTime() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

/** "102.000", "Rp102.000", "102000" -> 102000. null kalau bukan bilangan bulat >= 0. */
export function parseRupiah(teks: string): Rupiah | null {
  const bersih = teks.replace(/rp/i, "").replace(/[.\s]/g, "");
  if (!/^\d+$/.test(bersih)) return null;
  return Number(bersih);
}

/** "8%", "8", "2,5" -> angka. null kalau tidak valid atau di luar 0–100. */
export function parsePersen(teks: string): Persen | null {
  const bersih = teks.replace("%", "").replace(",", ".").trim();
  if (!/^\d+(\.\d+)?$/.test(bersih)) return null;
  const n = Number(bersih);
  return n >= 0 && n <= 100 ? n : null;
}

/** Nama bulan Indonesia, indeks 0 = Januari. Dipakai juga pembaca tanggal AI palsu. */
export const NAMA_BULAN = BULAN;
