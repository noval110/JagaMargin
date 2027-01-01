// Enam alat agen. Backend mengikat toko, pengumuman, dan analisis; AI hanya memanggil.
// Tiap alat mencatat langkahnya ke LOG_AGEN. Tidak ada alat yang menyentuh harga produk.

import { z } from "zod";
import { formatPersen } from "@/domain/format";
import { jedaPemberitahuan } from "@/domain/jeda";
import { opsiHarga } from "@/domain/opsi";
import {
  NAMA_FUNGSI,
  type NamaFungsi,
  type OpsiHarga,
  type Produk,
  type TarifBiaya,
  type TarifHitung,
} from "@/domain/types";
import { hitungUntung } from "@/domain/uang";
import type {
  AlatAgen,
  DampakProduk,
  HasilAmbilProduk,
  HasilBandingkanOpsi,
  HasilBuatUsulan,
  HasilCekJeda,
  HasilHitungDampak,
  HasilSimpanTarif,
} from "@/server/ai/contract";
import type { Repo } from "@/server/repo/contract";
import { pasanganTarif, produkTerdampak } from "@/server/services/bersama";

export interface IkatanAlat {
  repo: Repo;
  tokoId: number;
  analisisId: number;
  pengumumanId: number;
}

/** Hasil cek jeda; tanggalLengkap false kalau salah satu tanggal belum diketahui. */
export type HasilCekJedaLengkap = HasilCekJeda & { tanggalLengkap: boolean };

const skemaPilihan = z.object({
  produkId: z.number().int().positive(),
  jenisOpsi: z.enum(["naik_harga", "paket", "kurangi_promo", "berhenti_jual"]),
  hargaBaru: z.number().int().positive().max(1_000_000_000),
  isiPaketBaru: z.number().int().min(1).max(100),
  judul: z.string().trim().min(1).max(120),
  alasan: z.string().trim().min(1).max(600),
});
const skemaBuatUsulan = z.object({ usulan: z.array(skemaPilihan).max(500) });

type Pilihan = z.infer<typeof skemaPilihan>;

/**
 * Pilihan AI harus cocok dengan opsi yang dihitung ulang src/domain untuk produk sekarang.
 * AI tidak dipercaya untuk angka: harga dan isi paket diperiksa terhadap opsi domain.
 */
function cocokkanOpsi(u: Pilihan, produk: Produk, opsi: OpsiHarga[]): void {
  const o = opsi.find((x) => x.jenisOpsi === u.jenisOpsi);
  if (!o || !o.tersedia) throw new Error(`Opsi ${u.jenisOpsi} tidak tersedia untuk produk ${produk.id}`);
  if (u.isiPaketBaru !== o.isiPaketBaru) {
    throw new Error(`Isi paket ${u.isiPaketBaru} tidak sesuai opsi ${u.jenisOpsi} produk ${produk.id}`);
  }
  if (u.jenisOpsi === "berhenti_jual") {
    if (u.hargaBaru !== produk.harga || u.isiPaketBaru !== produk.isiPaket) {
      throw new Error(`Berhenti jual produk ${produk.id} tidak boleh mengubah harga atau isi paket`);
    }
    return;
  }
  // Naik harga dan paket boleh dibulatkan ke atas, tidak boleh di bawah harga hasil hitungan.
  if (u.hargaBaru < o.hargaBaru) {
    throw new Error(`Harga ${u.hargaBaru} di bawah opsi ${u.jenisOpsi} produk ${produk.id} (${o.hargaBaru})`);
  }
}
const skemaBandingkan = z.object({ produkIds: z.array(z.number().int().positive()).max(500) });

export function buatAlatAgen({ repo, tokoId, analisisId, pengumumanId }: IkatanAlat): AlatAgen {
  /** Hasil langkah yang sudah selesai; lempar kalau belum. */
  async function hasilLangkah<T>(fungsi: NamaFungsi): Promise<T> {
    const l = (await repo.langkah.listByAnalisis(analisisId)).find((x) => x.fungsi === fungsi);
    if (l?.status !== "selesai") throw new Error(`Langkah ${fungsi} belum selesai`);
    return l.hasil as T;
  }

  async function kerjakan<T>(fungsi: NamaFungsi, kerja: () => Promise<{ hasil: T; ringkasan: string }>): Promise<T> {
    const analisis = await repo.analisis.get(analisisId);
    if (!analisis || analisis.tokoId !== tokoId || analisis.pengumumanId !== pengumumanId) {
      throw new Error(`Analisis ${analisisId} tidak cocok dengan toko atau pengumuman`);
    }
    if (analisis.status !== "berjalan") throw new Error(`Analisis ${analisisId} tidak sedang berjalan`);

    const langkah = await repo.langkah.listByAnalisis(analisisId);
    const urutan = NAMA_FUNGSI.indexOf(fungsi);
    const belum = langkah.filter((l) => NAMA_FUNGSI.indexOf(l.fungsi) < urutan && l.status !== "selesai");
    if (belum.length > 0) throw new Error(`${fungsi} dipanggil sebelum ${belum[0].fungsi} selesai`);
    if (langkah.find((l) => l.fungsi === fungsi)?.status === "selesai") {
      throw new Error(`${fungsi} sudah selesai`);
    }

    await repo.langkah.update(analisisId, fungsi, { status: "berjalan" });
    const { hasil, ringkasan } = await kerja();
    await repo.langkah.update(analisisId, fungsi, { status: "selesai", ringkasan, hasil });
    return hasil;
  }

  async function tarifTersimpan(): Promise<{ tarif: TarifBiaya; pasangan: { lama: TarifHitung; baru: TarifHitung } }> {
    const { tarif } = await hasilLangkah<HasilSimpanTarif>("simpan_tarif");
    const pasangan = pasanganTarif(tarif);
    if (!pasangan) throw new Error("Tarif belum lengkap");
    return { tarif, pasangan };
  }

  async function terdampakTersimpan(): Promise<Produk[]> {
    return (await hasilLangkah<HasilAmbilProduk>("ambil_produk_terdampak")).terdampak;
  }

  return {
    simpan_tarif: () =>
      kerjakan<HasilSimpanTarif>("simpan_tarif", async () => {
        const p = await repo.pengumuman.get(pengumumanId);
        if (!p || p.tokoId !== tokoId) throw new Error(`Pengumuman ${pengumumanId} bukan milik toko`);
        const tarif = (await repo.tarif.listByPengumuman(pengumumanId))[0];
        if (!tarif || !tarif.kategori.trim() || tarif.persenBaru == null || tarif.biayaTetap == null) {
          throw new Error("Tarif pengumuman belum lengkap");
        }
        const baru = formatPersen(tarif.persenBaru);
        const ringkasan =
          tarif.persenLama != null
            ? `${tarif.kategori} ${formatPersen(tarif.persenLama)} ke ${baru}`
            : `${tarif.kategori} ke ${baru}`;
        return { hasil: { tarif }, ringkasan };
      }),

    cek_jeda_pemberitahuan: () =>
      kerjakan<HasilCekJedaLengkap>("cek_jeda_pemberitahuan", async () => {
        const p = await repo.pengumuman.get(pengumumanId);
        if (!p) throw new Error(`Pengumuman ${pengumumanId} tidak ditemukan`);
        if (!p.tglDiumumkan || !p.tglBerlaku) {
          return {
            hasil: { hari: 0, memenuhiTigaBulan: false, tanggalLengkap: false },
            ringkasan: "Tanggal tidak lengkap",
          };
        }
        const j = jedaPemberitahuan(p.tglDiumumkan, p.tglBerlaku);
        return {
          hasil: { ...j, tanggalLengkap: true },
          ringkasan: `${j.hari} hari, ${j.memenuhiTigaBulan ? "memenuhi tiga bulan" : "kurang dari tiga bulan"}`,
        };
      }),

    ambil_produk_terdampak: () =>
      kerjakan<HasilAmbilProduk>("ambil_produk_terdampak", async () => {
        const { tarif } = await tarifTersimpan();
        const semua = await repo.produk.listByToko(tokoId);
        const terdampak = produkTerdampak(semua, tarif.kategori);
        const totalProduk = semua.filter((p) => p.aktif).length;
        return {
          hasil: { kategori: tarif.kategori, terdampak, totalProduk },
          ringkasan: `${terdampak.length} dari ${totalProduk} produk`,
        };
      }),

    hitung_dampak: () =>
      kerjakan<HasilHitungDampak>("hitung_dampak", async () => {
        const { tarif, pasangan } = await tarifTersimpan();
        const terdampak = await terdampakTersimpan();
        const dampak: DampakProduk[] = terdampak.map((p) => {
          const untungLama = hitungUntung(p, pasangan.lama).untung;
          const untungBaru = hitungUntung(p, pasangan.baru).untung;
          return { produkId: p.id, nama: p.nama, untungLama, untungBaru, rugi: untungBaru < 0 };
        });
        const jumlahRugi = dampak.filter((d) => d.rugi).length;
        return {
          hasil: {
            persenLama: tarif.persenLama ?? pasangan.baru.persen,
            persenBaru: pasangan.baru.persen,
            dampak,
            jumlahRugi,
          },
          ringkasan: `${jumlahRugi} rugi, ${dampak.length - jumlahRugi} masih untung`,
        };
      }),

    bandingkan_opsi: (input) =>
      kerjakan<HasilBandingkanOpsi>("bandingkan_opsi", async () => {
        const { produkIds } = skemaBandingkan.parse(input);
        if (new Set(produkIds).size !== produkIds.length) throw new Error("Produk ganda di bandingkan_opsi");
        const { pasangan } = await tarifTersimpan();
        const terdampak = await terdampakTersimpan();
        const perProduk = produkIds.map((id) => {
          const p = terdampak.find((x) => x.id === id);
          if (!p) throw new Error(`Produk ${id} tidak termasuk produk terdampak`);
          return {
            produkId: p.id,
            nama: p.nama,
            untungBaruSekarang: hitungUntung(p, pasangan.baru).untung,
            opsi: opsiHarga(p, pasangan.lama, pasangan.baru),
          };
        });
        const ringkasan =
          perProduk.length === 0 ? "Tidak ada yang perlu dibandingkan" : `${perProduk[0].opsi.length} pilihan dibandingkan`;
        return { hasil: { perProduk }, ringkasan };
      }),

    buat_usulan: (input) =>
      kerjakan<HasilBuatUsulan>("buat_usulan", async () => {
        const { usulan: pilihan } = skemaBuatUsulan.parse(input);
        const terdampak = await terdampakTersimpan();
        const { pasangan } = await tarifTersimpan();
        const dipakai = new Set<number>();
        const siap = [];
        for (const u of pilihan) {
          if (dipakai.has(u.produkId)) throw new Error(`Produk ${u.produkId} muncul lebih dari sekali`);
          dipakai.add(u.produkId);
          if (!terdampak.some((x) => x.id === u.produkId)) {
            throw new Error(`Produk ${u.produkId} tidak termasuk produk terdampak`);
          }
          const produk = await repo.produk.get(u.produkId);
          if (!produk || produk.tokoId !== tokoId) throw new Error(`Produk ${u.produkId} bukan milik toko`);
          cocokkanOpsi(u, produk, opsiHarga(produk, pasangan.lama, pasangan.baru));
          siap.push({ u, produk });
        }

        await repo.usulan.hapusMenungguByAnalisis(analisisId);
        const usulan = [];
        for (const { u, produk } of siap) {
          usulan.push(
            await repo.usulan.tambah({
              analisisId,
              produkId: produk.id,
              jenisOpsi: u.jenisOpsi,
              judul: u.judul,
              alasan: u.alasan,
              hargaLama: produk.harga,
              hargaBaru: u.hargaBaru,
              isiPaketLama: produk.isiPaket,
              isiPaketBaru: u.isiPaketBaru,
            }),
          );
        }
        return { hasil: { usulan }, ringkasan: usulan.length > 0 ? `${usulan.length} usulan siap` : "Tidak ada usulan" };
      }),
  };
}
