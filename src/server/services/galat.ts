import type { z } from "zod";

/**
 * Data tidak ada, atau ada tetapi milik toko lain. Keduanya sengaja tidak dibedakan
 * supaya pengguna tidak bisa menebak id milik toko lain. Halaman memanggil notFound().
 */
export class TidakDitemukan extends Error {
  constructor() {
    super("Tidak ditemukan");
    this.name = "TidakDitemukan";
  }
}

export function isTidakDitemukan(e: unknown): e is TidakDitemukan {
  return e instanceof TidakDitemukan;
}

/** Hasil mutasi yang bisa gagal karena alasan yang perlu ditampilkan ke pengguna. */
export type HasilAksi = { ok: true } | { ok: false; error: string };

/** Fungsi yang menjalankan tugas di latar, misalnya after() dari next/server. */
export type Penjadwal = (tugas: () => Promise<void>) => void;

/** Ubah issue Zod jadi pesan per kolom (pesan pertama tiap kolom). */
export function errorPerKolom(error: z.ZodError): Record<string, string> {
  const hasil: Record<string, string> = {};
  for (const issue of error.issues) {
    const kolom = String(issue.path[0] ?? "_");
    hasil[kolom] ??= issue.message;
  }
  return hasil;
}
