"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { parsePersen, parseRupiah } from "@/domain/format";
import { butuhSesi } from "@/server/auth";
import { cobaLagi } from "@/server/services/analisis";
import { errorPerKolom, type HasilAksi } from "@/server/services/galat";
import {
  bacaPengumuman,
  MAKS_PDF,
  simpanPeriksa,
  skemaPeriksa,
  type InputPeriksa,
  type KodeGagalBaca,
} from "@/server/services/pengumuman";
import { pesanGalat, skemaId, teks } from "./bantu";

export interface StateBaca {
  kode?: KodeGagalBaca | "galat";
  /** Judul kotak error, misalnya "Ini sepertinya bukan pengumuman biaya." */
  judul?: string;
  pesan?: string;
  /** Teks yang tadi dikirim, untuk mengisi ulang textarea. */
  teks?: string;
}

const PESAN_BACA: Record<KodeGagalBaca, { judul: string; pesan: string }> = {
  kosong: {
    judul: "Tempel teks pengumumannya dulu.",
    pesan: "Kolom ini masih kosong. Tempel teks pengumuman atau pilih berkas PDF.",
  },
  bukan_biaya: {
    judul: "Ini sepertinya bukan pengumuman biaya.",
    pesan: "AI tidak menemukan tarif atau potongan di teks ini. Tidak ada data yang disimpan.",
  },
  ai_gagal: {
    judul: "AI tidak menjawab.",
    pesan: "Coba lagi sebentar lagi. Tidak ada data yang disimpan.",
  },
  pdf_tidak_valid: {
    judul: "Berkas ini bukan PDF.",
    pesan: "Pilih berkas .pdf yang bisa dibuka. Tidak ada data yang disimpan.",
  },
  pdf_terlalu_besar: {
    judul: "Berkas PDF terlalu besar.",
    pesan: "Ukuran berkas maksimal 5 MB. Tidak ada data yang disimpan.",
  },
  terlalu_panjang: {
    judul: "Teks pengumuman terlalu panjang.",
    pesan: "Maksimal 20.000 karakter. Tempel bagian yang memuat tarif saja.",
  },
};

/** Form field: "teks" (textarea) dan/atau "pdf" (file). Sukses: redirect ke /pengumuman/[id]/periksa. */
export async function aksiBacaPengumuman(_prev: StateBaca, form: FormData): Promise<StateBaca> {
  const sesi = await butuhSesi();
  const isiTeks = teks(form.get("teks"));
  const berkas = form.get("pdf");

  let pengumumanId: number;
  try {
    let pdf: { nama: string; data: Uint8Array } | null = null;
    if (berkas instanceof File && berkas.size > 0) {
      // Ukuran dicek sebelum membaca isi supaya berkas besar tidak dimuat ke memori.
      if (berkas.size > MAKS_PDF && !isiTeks.trim()) {
        return { kode: "pdf_terlalu_besar", ...PESAN_BACA.pdf_terlalu_besar, teks: isiTeks };
      }
      pdf = { nama: berkas.name, data: new Uint8Array(await berkas.arrayBuffer()) };
    }
    const hasil = await bacaPengumuman(sesi.tokoId, { teks: isiTeks, pdf });
    if (!hasil.ok) return { kode: hasil.kode, ...PESAN_BACA[hasil.kode], teks: isiTeks };
    pengumumanId = hasil.pengumumanId;
  } catch (e) {
    return { kode: "galat", judul: "Gagal membaca.", pesan: pesanGalat(e, "Gagal membaca pengumuman"), teks: isiTeks };
  }
  revalidatePath("/pengumuman");
  revalidatePath("/ringkasan");
  redirect(`/pengumuman/${pengumumanId}/periksa`);
}

export interface StatePeriksa {
  error?: string;
  /** Kunci = nama field form. */
  errorKolom?: Record<string, string>;
  /** Nilai yang tadi dikirim (string apa adanya), untuk mengisi ulang form. */
  nilai?: Record<string, string>;
}

const FIELD_PERIKSA = [
  "marketplace",
  "kategori",
  "persenLama",
  "persenBaru",
  "tglDiumumkan",
  "tglBerlaku",
  "biayaTetap",
  "batasMaksimal",
] as const;

/**
 * Dipakai dengan bind: `aksiSimpanPeriksa.bind(null, pengumumanId)`.
 * Form field: marketplace, kategori, persenLama, persenBaru ("8%" boleh), tglDiumumkan, tglBerlaku
 * ("YYYY-MM-DD"), biayaTetap, batasMaksimal ("Rp1.250" boleh). Kosong = tidak disebutkan.
 * Sukses: agen dijalankan di latar, redirect ke /pengumuman/[id]/hitung.
 */
export async function aksiSimpanPeriksa(
  pengumumanId: number,
  _prev: StatePeriksa,
  form: FormData,
): Promise<StatePeriksa> {
  const sesi = await butuhSesi();
  const nilai = Object.fromEntries(FIELD_PERIKSA.map((f) => [f, teks(form.get(f)).trim()])) as Record<
    (typeof FIELD_PERIKSA)[number],
    string
  >;
  if (!skemaId.safeParse(pengumumanId).success) return { error: "Pengumuman tidak ditemukan.", nilai };

  const errorUrai: Record<string, string> = {};
  const persen = (f: "persenLama" | "persenBaru") => {
    if (!nilai[f]) return null;
    const n = parsePersen(nilai[f]);
    if (n === null) errorUrai[f] = "Tulis persen antara 0 dan 100, misalnya 8%.";
    return n;
  };
  const rupiah = (f: "biayaTetap" | "batasMaksimal") => {
    if (!nilai[f]) return null;
    const n = parseRupiah(nilai[f]);
    if (n === null) errorUrai[f] = "Tulis angka rupiah, misalnya 1.250.";
    return n;
  };
  const input = {
    marketplace: nilai.marketplace || null,
    kategori: nilai.kategori,
    persenLama: persen("persenLama"),
    persenBaru: persen("persenBaru"),
    tglDiumumkan: nilai.tglDiumumkan || null,
    tglBerlaku: nilai.tglBerlaku,
    biayaTetap: rupiah("biayaTetap"),
    batasMaksimal: rupiah("batasMaksimal"),
  } as InputPeriksa;

  if (Object.keys(errorUrai).length > 0) {
    // Jangan simpan apa pun kalau ada kolom yang tidak bisa diurai; tampilkan semua pesan sekaligus.
    const cek = skemaPeriksa.safeParse(input);
    const dariSkema = cek.success ? {} : errorPerKolom(cek.error);
    return { errorKolom: { ...dariSkema, ...errorUrai }, nilai };
  }

  try {
    const hasil = await simpanPeriksa(sesi.tokoId, pengumumanId, input, (tugas) => after(tugas));
    if (!hasil.ok) return { error: hasil.error, errorKolom: hasil.errorKolom, nilai };
  } catch (e) {
    return { error: pesanGalat(e, "Gagal menyimpan hasil periksa"), nilai };
  }
  revalidatePath("/pengumuman");
  revalidatePath("/ringkasan");
  redirect(`/pengumuman/${pengumumanId}/hitung`);
}

/** Tombol "Coba lagi langkah N". Agen dilanjutkan di latar; layar hitung terus polling. */
export async function aksiCobaLagi(analisisId: number): Promise<HasilAksi> {
  const sesi = await butuhSesi();
  if (!skemaId.safeParse(analisisId).success) return { ok: false, error: "Hitungan tidak ditemukan." };
  try {
    return await cobaLagi(sesi.tokoId, analisisId, (tugas) => after(tugas));
  } catch (e) {
    return { ok: false, error: pesanGalat(e, "Gagal mengulang hitungan") };
  }
}
