import { z } from "zod";
import type { Keputusan, LogAgen, Produk, Tanggal, TarifHitung, UsulanHarga } from "@/domain/types";
import type { HasilAmbilProduk, HasilBuatUsulan, HasilHitungDampak } from "@/server/ai/contract";
import type { Sesi } from "@/server/auth";
import { getRepo } from "@/server/repo";
import { isUsulanBasi } from "@/server/repo/contract";
import type { HasilCekJedaLengkap } from "@/server/tools/alat";
import {
  analisisAcuan,
  batang,
  pasanganTarif,
  sekarangISO,
  tarifAnalisis,
  usulanMilik,
  type Batang,
} from "./bersama";
import type { HasilAksi } from "./galat";

export interface KeputusanTerakhir {
  keputusan: Keputusan;
  hargaFinal: number;
  /** null untuk penolakan (repo tidak menyimpan jejak tolak yang bisa dibaca per usulan). */
  oleh: string | null;
  waktu: string | null;
}

export interface KartuUsulan {
  usulan: UsulanHarga;
  /** Produk dalam keadaan sekarang. */
  produk: Produk;
  /** Tarif baru analisis acuan, untuk pratinjau harga di klien dengan hitungUntung. null kalau belum ada analisis. */
  tarifBaru: TarifHitung | null;
  /** Batang untuk usulan.hargaBaru dan usulan.isiPaketBaru dengan tarif baru. */
  batangBaru: Batang | null;
  /** Batang untuk usulan.hargaLama dan usulan.isiPaketLama dengan tarif baru (kalau harga tidak diubah). */
  batangLama: Batang | null;
  /** Untung per pesanan dengan harga baru. 0 untuk "berhenti_jual" (produk tidak dijual lagi). */
  untungBaru: number | null;
  /** false untuk "kembalikan" (harga final usulan.hargaBaru) dan "berhenti_jual" (harga final = harga produk sekarang). */
  hargaBisaDiubah: boolean;
  /** null kalau masih menunggu. */
  keputusan: KeputusanTerakhir | null;
}

export interface ButirLangkah {
  fungsi: LogAgen["fungsi"];
  /** Teks panel "Langkah kerja AI", misalnya "Mengecek jeda: 92 hari". */
  teks: string;
  selesai: boolean;
}

export interface DataUsulan {
  analisisId: number | null;
  pengumumanId: number | null;
  tglBerlaku: Tanggal | null;
  kartu: KartuUsulan[];
  /** Langkah analisis acuan (kosong kalau belum ada). */
  langkah: LogAgen[];
  ringkasanLangkah: ButirLangkah[];
  jumlahMenunggu: number;
  jumlahDiputuskan: number;
  total: number;
}

function ringkasLangkah(langkah: LogAgen[]): ButirLangkah[] {
  return langkah.map((l) => {
    const h = l.hasil as Record<string, unknown> | null;
    const selesai = l.status === "selesai" && h != null;
    let teks: string;
    switch (l.fungsi) {
      case "simpan_tarif":
        teks = "Menyimpan tarif baru";
        break;
      case "cek_jeda_pemberitahuan": {
        const j = h as HasilCekJedaLengkap | null;
        teks = !selesai
          ? "Mengecek jeda"
          : j?.tanggalLengkap === false
            ? "Mengecek jeda: tanggal tidak lengkap"
            : `Mengecek jeda: ${j?.hari} hari`;
        break;
      }
      case "ambil_produk_terdampak":
        teks = selesai
          ? `Menemukan ${(h as unknown as HasilAmbilProduk).terdampak.length} produk terdampak`
          : "Mencari produk terdampak";
        break;
      case "hitung_dampak":
        teks = selesai
          ? `Menemukan ${(h as unknown as HasilHitungDampak).jumlahRugi} produk yang rugi`
          : "Menghitung untung dengan tarif baru";
        break;
      case "bandingkan_opsi": {
        const per = (h as { perProduk?: Array<{ opsi: unknown[] }> } | null)?.perProduk ?? [];
        teks = !selesai
          ? "Membandingkan pilihan"
          : per.length === 0
            ? "Tidak ada yang perlu dibandingkan"
            : `Membandingkan ${per[0].opsi.length} pilihan per produk`;
        break;
      }
      case "buat_usulan":
        teks = selesai ? `Menyusun ${(h as unknown as HasilBuatUsulan).usulan.length} usulan` : "Menyusun usulan";
        break;
    }
    return { fungsi: l.fungsi, teks, selesai };
  });
}

/**
 * Usulan yang ditampilkan: semua usulan analisis acuan (analisis selesai terbaru dari pengumuman
 * terbaru yang dihitung) ditambah usulan "kembalikan" yang menunggu atau muncul/diputuskan
 * sesudah analisis itu.
 */
export async function getUsulan(tokoId: number): Promise<DataUsulan> {
  const repo = getRepo();
  const acuan = await analisisAcuan(repo, tokoId);
  const [semuaUsulan, semuaProduk, riwayat] = await Promise.all([
    repo.usulan.listByToko(tokoId),
    repo.produk.listByToko(tokoId),
    repo.riwayat.listByToko(tokoId),
  ]);

  const langkah = acuan ? await repo.langkah.listByAnalisis(acuan.analisis.id) : [];
  const tarif = acuan ? await tarifAnalisis(repo, acuan.analisis, langkah) : null;
  const tarifBaru = pasanganTarif(tarif)?.baru ?? null;
  const batasWaktu = acuan?.analisis.dibuatPada ?? "";

  /** Persetujuan "setuju" terakhir per usulan, dari riwayat (urut terbaru dulu). */
  const setujuTerakhir = new Map<number, { hargaFinal: number; oleh: string; waktu: string }>();
  for (const r of riwayat) {
    if (r.persetujuan.keputusan === "setuju" && !setujuTerakhir.has(r.usulan.id)) {
      setujuTerakhir.set(r.usulan.id, {
        hargaFinal: r.persetujuan.hargaFinal,
        oleh: r.persetujuan.oleh,
        waktu: r.persetujuan.waktu,
      });
    }
  }

  const dariAnalisis = acuan
    ? semuaUsulan.filter((u) => u.analisisId === acuan.analisis.id).sort((a, b) => a.id - b.id)
    : [];
  const kembalikan = semuaUsulan
    .filter(
      (u) =>
        u.jenisOpsi === "kembalikan" &&
        (u.status === "menunggu" ||
          u.dibuatPada > batasWaktu ||
          (setujuTerakhir.get(u.id)?.waktu ?? "") > batasWaktu),
    )
    .sort((a, b) => a.id - b.id);

  const kartu: KartuUsulan[] = [];
  for (const usulan of [...dariAnalisis, ...kembalikan]) {
    const produk = semuaProduk.find((p) => p.id === usulan.produkId);
    if (!produk) continue;
    const b = tarifBaru
      ? batang({ harga: usulan.hargaBaru, modal: produk.modal, isiPaket: usulan.isiPaketBaru }, tarifBaru)
      : null;
    const lama = tarifBaru
      ? batang({ harga: usulan.hargaLama, modal: produk.modal, isiPaket: usulan.isiPaketLama }, tarifBaru)
      : null;
    const setuju = setujuTerakhir.get(usulan.id);
    kartu.push({
      usulan,
      produk,
      tarifBaru,
      batangBaru: b,
      batangLama: lama,
      untungBaru: usulan.jenisOpsi === "berhenti_jual" ? 0 : (b?.untung ?? null),
      hargaBisaDiubah: usulan.jenisOpsi !== "kembalikan" && usulan.jenisOpsi !== "berhenti_jual",
      keputusan:
        usulan.status === "disetujui"
          ? {
              keputusan: "setuju",
              // usulan.hargaBaru tetap angka AI; harga yang benar-benar disetujui ada di persetujuan.
              hargaFinal: setuju?.hargaFinal ?? usulan.hargaBaru,
              oleh: setuju?.oleh ?? null,
              waktu: setuju?.waktu ?? null,
            }
          : usulan.status === "ditolak"
            ? { keputusan: "tolak", hargaFinal: usulan.hargaLama, oleh: null, waktu: null }
            : null,
    });
  }

  const jumlahMenunggu = kartu.filter((k) => k.usulan.status === "menunggu").length;
  return {
    analisisId: acuan?.analisis.id ?? null,
    pengumumanId: acuan?.pengumuman.id ?? null,
    tglBerlaku: acuan?.pengumuman.tglBerlaku ?? null,
    kartu,
    langkah,
    ringkasanLangkah: ringkasLangkah(langkah),
    jumlahMenunggu,
    jumlahDiputuskan: kartu.length - jumlahMenunggu,
    total: kartu.length,
  };
}

/** Badge menu Usulan; dihitung sama persis dengan judul halaman Usulan. */
export async function getJumlahMenunggu(tokoId: number): Promise<number> {
  return (await getUsulan(tokoId)).jumlahMenunggu;
}

const skemaHarga = z
  .number({ error: "Isi harga baru." })
  .int("Harga harus bilangan bulat rupiah.")
  .min(1, "Harga harus lebih dari 0.")
  .max(1_000_000_000, "Harga terlalu besar.");

// Pengecekan status sebelum repo supaya pesan untuk pengguna jelas; repo tetap menolak kalau
// status berubah di antara keduanya (dua klik bersamaan).

/** Menyetujui usulan. Satu-satunya jalur (bersama ubahPilihan) yang mengubah harga produk. */
export const PESAN_USULAN_BASI = "Harga produk sudah berubah sejak usulan ini dibuat.";

export async function setujuiUsulan(sesi: Sesi, usulanId: number, hargaFinal: number): Promise<HasilAksi> {
  const repo = getRepo();
  const { usulan, produk } = await usulanMilik(repo, sesi.tokoId, usulanId);
  if (usulan.status !== "menunggu") return { ok: false, error: "Usulan ini sudah diputuskan." };
  if (produk.harga !== usulan.hargaLama || produk.isiPaket !== usulan.isiPaketLama) {
    return { ok: false, error: PESAN_USULAN_BASI };
  }
  // Berhenti jual tidak mengubah harga, jadi harga final = harga sekarang, bukan angka di usulan.
  const harga =
    usulan.jenisOpsi === "berhenti_jual"
      ? produk.harga
      : usulan.jenisOpsi === "kembalikan"
        ? usulan.hargaBaru
        : hargaFinal;
  const cek = skemaHarga.safeParse(harga);
  if (!cek.success) return { ok: false, error: cek.error.issues[0].message };
  try {
    await repo.keputusan.setujui({ usulanId, hargaFinal: cek.data, oleh: sesi.namaTampil, waktu: sekarangISO() });
  } catch (e) {
    if (isUsulanBasi(e)) return { ok: false, error: PESAN_USULAN_BASI };
    console.error(`Gagal menyetujui usulan ${usulanId}:`, e);
    return { ok: false, error: "Usulan ini tidak bisa disetujui. Muat ulang halaman lalu coba lagi." };
  }
  return { ok: true };
}

export async function tolakUsulan(sesi: Sesi, usulanId: number): Promise<HasilAksi> {
  const repo = getRepo();
  const { usulan } = await usulanMilik(repo, sesi.tokoId, usulanId);
  if (usulan.status !== "menunggu") return { ok: false, error: "Usulan ini sudah diputuskan." };
  try {
    await repo.keputusan.tolak({ usulanId, oleh: sesi.namaTampil, waktu: sekarangISO() });
  } catch (e) {
    console.error(`Gagal menolak usulan ${usulanId}:`, e);
    return { ok: false, error: "Usulan ini tidak bisa ditolak. Muat ulang halaman lalu coba lagi." };
  }
  return { ok: true };
}

/** "Ubah pilihan": usulan kembali menunggu; kalau tadinya disetujui, harga produk kembali. */
export async function ubahPilihan(sesi: Sesi, usulanId: number): Promise<HasilAksi> {
  const repo = getRepo();
  const { usulan } = await usulanMilik(repo, sesi.tokoId, usulanId);
  if (usulan.status === "menunggu") return { ok: false, error: "Usulan ini belum diputuskan." };
  try {
    await repo.keputusan.batalkan({ usulanId, oleh: sesi.namaTampil, waktu: sekarangISO() });
  } catch (e) {
    console.error(`Gagal mengubah pilihan usulan ${usulanId}:`, e);
    return {
      ok: false,
      error: "Harga produk ini sudah berubah lagi sesudah keputusan itu, jadi pilihannya tidak bisa diubah.",
    };
  }
  return { ok: true };
}
