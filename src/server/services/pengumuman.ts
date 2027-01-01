import { z } from "zod";
import { formatPersen, formatTanggal } from "@/domain/format";
import { jedaPemberitahuan } from "@/domain/jeda";
import type { KolomBacaan, PengumumanBiaya, TarifBiaya } from "@/domain/types";
import { getAI } from "@/server/ai";
import { getRepo } from "@/server/repo";
import { jalankanAnalisis } from "./analisis";
import { pengumumanMilik, tarifPertama } from "./bersama";
import { errorPerKolom, type Penjadwal } from "./galat";

// ---------- Daftar "Pernah dibaca" ----------

export type NadaStatus = "merah" | "biasa" | "redup";

export interface ItemPengumuman {
  id: number;
  /** "Fashion naik ke 15%", "Alat tulis turun ke 5%", "Fashion tetap 8%", atau "Pengumuman biaya". */
  judul: string;
  /** "Marketplace A, berlaku 1 Januari 2027". */
  keterangan: string;
  status: PengumumanBiaya["status"];
  label: string;
  nada: NadaStatus;
  /** dibaca → periksa, diperiksa → hitung, dihitung → /usulan. */
  href: string;
}

export function judulPengumuman(tarif: TarifBiaya | null): string {
  if (!tarif || !tarif.kategori || tarif.persenBaru == null) return "Pengumuman biaya";
  const baru = formatPersen(tarif.persenBaru);
  if (tarif.persenLama == null) return `${tarif.kategori} jadi ${baru}`;
  if (tarif.persenBaru > tarif.persenLama) return `${tarif.kategori} naik ke ${baru}`;
  if (tarif.persenBaru < tarif.persenLama) return `${tarif.kategori} turun ke ${baru}`;
  return `${tarif.kategori} tetap ${baru}`;
}

export async function listPengumuman(tokoId: number): Promise<ItemPengumuman[]> {
  const repo = getRepo();
  const daftar = await repo.pengumuman.listByToko(tokoId);
  return Promise.all(
    daftar.map(async (p): Promise<ItemPengumuman> => {
      const tarif = await tarifPertama(repo, p.id);
      const bagian = [p.marketplace ?? "Marketplace tidak disebutkan"];
      if (p.tglBerlaku) bagian.push(`berlaku ${formatTanggal(p.tglBerlaku)}`);
      const dasar = { id: p.id, judul: judulPengumuman(tarif), keterangan: bagian.join(", "), status: p.status };

      if (p.status === "dibaca") {
        return { ...dasar, label: "Belum diperiksa", nada: "redup", href: `/pengumuman/${p.id}/periksa` };
      }
      const analisis = await repo.analisis.terbaruByPengumuman(p.id);
      if (p.status === "diperiksa" || !analisis) {
        const gagal = analisis?.status === "gagal";
        return {
          ...dasar,
          label: gagal ? "Hitungan berhenti" : "Sedang dihitung",
          nada: gagal ? "merah" : "biasa",
          href: `/pengumuman/${p.id}/hitung`,
        };
      }
      const usulan = await repo.usulan.listByAnalisis(analisis.id);
      const menunggu = usulan.filter((u) => u.status === "menunggu").length;
      const hasil =
        usulan.length === 0
          ? { label: "Tidak ada produk rugi", nada: "biasa" as const }
          : menunggu > 0
            ? { label: `${menunggu} usulan menunggu`, nada: "merah" as const }
            : { label: "Semua usulan sudah diputuskan", nada: "biasa" as const };
      return { ...dasar, ...hasil, href: "/usulan" };
    }),
  );
}

// ---------- Membaca pengumuman ----------

export const MAKS_TEKS = 20_000;
export const MAKS_PDF = 5 * 1024 * 1024;

export type KodeGagalBaca =
  | "kosong"
  | "bukan_biaya"
  | "ai_gagal"
  | "pdf_tidak_valid"
  | "pdf_terlalu_besar"
  | "terlalu_panjang";

export type HasilBaca = { ok: true; pengumumanId: number } | { ok: false; kode: KodeGagalBaca };

export interface InputBacaPengumuman {
  teks?: string | null;
  pdf?: { nama: string; data: Uint8Array } | null;
}

const AWAL_PDF = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"

function pdfSah(data: Uint8Array): boolean {
  return data.length >= AWAL_PDF.length && AWAL_PDF.every((b, i) => data[i] === b);
}

/** Membaca pengumuman dengan AI. Hanya menyimpan kalau isinya memang pengumuman biaya. */
export async function bacaPengumuman(tokoId: number, input: InputBacaPengumuman): Promise<HasilBaca> {
  const teks = input.teks?.trim() ?? "";
  const pdf = input.pdf && input.pdf.data.length > 0 ? input.pdf : null;
  if (!teks && !pdf) return { ok: false, kode: "kosong" };
  if (teks.length > MAKS_TEKS) return { ok: false, kode: "terlalu_panjang" };
  if (!teks && pdf) {
    if (pdf.data.length > MAKS_PDF) return { ok: false, kode: "pdf_terlalu_besar" };
    if (!pdfSah(pdf.data)) return { ok: false, kode: "pdf_tidak_valid" };
  }

  let hasil;
  try {
    hasil = await getAI().bacaPengumuman(teks ? { teks } : { pdf: pdf! });
  } catch (e) {
    console.error("AI gagal membaca pengumuman:", e);
    return { ok: false, kode: "ai_gagal" };
  }
  if (hasil.bukanBiaya) return { ok: false, kode: "bukan_biaya" };

  const repo = getRepo();
  const k = hasil.kolom;
  const pengumuman = await repo.pengumuman.tambah({
    tokoId,
    marketplace: k.marketplace,
    isi: hasil.teks,
    tglDiumumkan: k.tglDiumumkan,
    tglBerlaku: k.tglBerlaku,
    sorotan: hasil.sorotan,
  });
  if (k.kategori) {
    await repo.tarif.simpan(pengumuman.id, [
      {
        kategori: k.kategori,
        persenLama: k.persenLama,
        persenBaru: k.persenBaru,
        biayaTetap: k.biayaTetap,
        batasMaksimal: k.batasMaksimal,
      },
    ]);
  }
  return { ok: true, pengumumanId: pengumuman.id };
}

// ---------- Periksa ----------

export interface DataPeriksa {
  pengumuman: PengumumanBiaya;
  /** Nilai kolom saat ini: pengumuman + tarif pertama. Kolom yang tidak diketahui null. */
  kolom: KolomBacaan;
  /** null kalau salah satu tanggal kosong. */
  jeda: { hari: number; memenuhiTigaBulan: boolean } | null;
}

export async function getPeriksa(tokoId: number, pengumumanId: number): Promise<DataPeriksa> {
  const repo = getRepo();
  const pengumuman = await pengumumanMilik(repo, tokoId, pengumumanId);
  const tarif = await tarifPertama(repo, pengumumanId);
  const kolom: KolomBacaan = {
    marketplace: pengumuman.marketplace,
    kategori: tarif?.kategori || null,
    persenLama: tarif?.persenLama ?? null,
    persenBaru: tarif?.persenBaru ?? null,
    tglDiumumkan: pengumuman.tglDiumumkan,
    tglBerlaku: pengumuman.tglBerlaku,
    biayaTetap: tarif?.biayaTetap ?? null,
    batasMaksimal: tarif?.batasMaksimal ?? null,
  };
  const jeda =
    pengumuman.tglDiumumkan && pengumuman.tglBerlaku
      ? jedaPemberitahuan(pengumuman.tglDiumumkan, pengumuman.tglBerlaku)
      : null;
  return { pengumuman, kolom, jeda };
}

function tanggalSah(t: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return false;
  const d = new Date(`${t}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === t;
}

const tanggal = (pesanWajib: string) =>
  z.string({ error: pesanWajib }).trim().min(1, pesanWajib).refine(tanggalSah, "Tanggal tidak valid.");

const persen = (pesanWajib: string) =>
  z.number({ error: pesanWajib }).min(0, "Persen harus antara 0 dan 100.").max(100, "Persen harus antara 0 dan 100.");

const rupiahNol = (pesanWajib: string) =>
  z
    .number({ error: pesanWajib })
    .int("Tulis rupiah tanpa koma.")
    .min(0, "Tidak boleh negatif.")
    .max(1_000_000_000, "Angka terlalu besar.");

export const skemaPeriksa = z.object({
  marketplace: z.string().trim().max(80, "Maksimal 80 karakter.").nullish(),
  kategori: z.string({ error: "Isi kategori." }).trim().min(1, "Isi kategori.").max(40, "Maksimal 40 karakter."),
  persenLama: persen("Isi potongan lama.").nullish(),
  persenBaru: persen("Isi potongan baru."),
  tglDiumumkan: tanggal("Isi tanggal diumumkan.").nullish(),
  tglBerlaku: tanggal("Isi tanggal berlaku."),
  biayaTetap: rupiahNol("Isi biaya proses."),
  batasMaksimal: rupiahNol("Isi batas maksimal.").nullish(),
}).superRefine((d, ctx) => {
  // Format "YYYY-MM-DD" sudah dicek, jadi perbandingan string = perbandingan tanggal.
  if (d.tglDiumumkan && d.tglBerlaku && d.tglBerlaku < d.tglDiumumkan) {
    ctx.addIssue({
      code: "custom",
      path: ["tglBerlaku"],
      message: "Tanggal berlaku tidak boleh sebelum tanggal diumumkan.",
    });
  }
});

export type InputPeriksa = z.input<typeof skemaPeriksa>;

export type HasilPeriksa =
  | { ok: true; analisisId: number }
  | {
      ok: false;
      errorKolom: Partial<Record<keyof InputPeriksa, string>>;
      /** Pesan untuk seluruh form (bukan satu kolom), misalnya hitungan masih berjalan. */
      error?: string;
    };

export const PESAN_MASIH_DIHITUNG =
  "Pengumuman ini masih dihitung. Tunggu hitungannya selesai sebelum memeriksa ulang.";

/**
 * Menyimpan koreksi seller, menandai pengumuman "diperiksa", membuat analisis, lalu
 * menjadwalkan agen lewat `jadwalkan` (action memberi after()). Tanpa `jadwalkan`
 * agen tidak dijalankan; pemanggil (test) memanggil jalankanAnalisis sendiri.
 */
export async function simpanPeriksa(
  tokoId: number,
  pengumumanId: number,
  input: InputPeriksa,
  jadwalkan?: Penjadwal,
): Promise<HasilPeriksa> {
  const repo = getRepo();
  await pengumumanMilik(repo, tokoId, pengumumanId);
  const cek = skemaPeriksa.safeParse(input);
  if (!cek.success) return { ok: false, errorKolom: errorPerKolom(cek.error) };
  const d = cek.data;

  // Mengubah tarif saat agen masih jalan akan mencampur dua hitungan.
  const lama = await repo.analisis.terbaruByPengumuman(pengumumanId);
  if (lama?.status === "berjalan") return { ok: false, errorKolom: {}, error: PESAN_MASIH_DIHITUNG };
  // Usulan menunggu dari hitungan lama tidak boleh lagi disetujui lewat id sesudah diperiksa ulang.
  if (lama) await repo.usulan.hapusMenungguByAnalisis(lama.id);

  await repo.pengumuman.update(pengumumanId, {
    marketplace: d.marketplace || null,
    tglDiumumkan: d.tglDiumumkan || null,
    tglBerlaku: d.tglBerlaku,
    status: "diperiksa",
  });
  await repo.tarif.simpan(pengumumanId, [
    {
      kategori: d.kategori,
      persenLama: d.persenLama ?? null,
      persenBaru: d.persenBaru,
      biayaTetap: d.biayaTetap,
      batasMaksimal: d.batasMaksimal ?? null,
    },
  ]);
  const analisis = await repo.analisis.tambah(tokoId, pengumumanId);
  jadwalkan?.(() => jalankanAnalisis(analisis.id));
  return { ok: true, analisisId: analisis.id };
}
