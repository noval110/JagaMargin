// Test AI asli tanpa internet: jawaban Gemini diganti skenario, alat dan repo memakai yang sebenarnya.

import { ApiError, GenerateContentResponse, type Part } from "@google/genai";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getRepo } from "@/server/repo";
import { resetDb } from "@/server/repo/memory";
import { cobaLagi, getAnalisis, jalankanAnalisis } from "@/server/services/analisis";
import { bacaPengumuman, getPeriksa, simpanPeriksa } from "@/server/services/pengumuman";
import { getUsulan } from "@/server/services/usulan";
import { buatAIAsli, buatPanggilCadangan, type PanggilModel } from "./asli";
import type { AI } from "./contract";
import { buatAIPalsu, TEKS_CONTOH } from "./palsu";

const dipakai = vi.hoisted(() => ({ ai: undefined as unknown }));
vi.mock("@/server/ai", () => ({ getAI: () => dipakai.ai as AI }));

type Permintaan = Parameters<PanggilModel>[0];

function jawab(...parts: Part[]): GenerateContentResponse {
  return Object.assign(new GenerateContentResponse(), { candidates: [{ content: { role: "model", parts } }] });
}
const alat = (name: string, args: Record<string, unknown> = {}): Part => ({ functionCall: { id: name, name, args } });

/** Model yang menjawab sesuai daftar, satu per panggilan. Panggilan ke-n dicatat di `permintaan`. */
function skenario(...daftar: Array<GenerateContentResponse | Error>) {
  const permintaan: Permintaan[] = [];
  const panggil: PanggilModel = async (p) => {
    permintaan.push(structuredClone(p));
    const j = daftar.shift();
    if (!j) throw new Error("skenario habis");
    if (j instanceof Error) throw j;
    return j;
  };
  return { ai: buatAIAsli(panggil), permintaan };
}

type Isian = [nilai: string | number, kutipan: string, konteks?: string];
function jawabBacaan(isi: Record<string, Isian>, lain: object = {}) {
  const nama = [
    "marketplace", "kategori", "persenLama", "persenBaru", "tglDiumumkan", "tglBerlaku", "biayaTetap", "batasMaksimal",
  ];
  const kolom = Object.fromEntries(
    nama.map((k) => [k, { nilai: isi[k]?.[0] ?? null, kutipan: isi[k]?.[1] ?? null, konteks: isi[k]?.[2] ?? null }]),
  );
  return jawab({ text: JSON.stringify({ bukanBiaya: false, kolom, ...lain }) });
}
const LENGKAP: Record<string, Isian> = {
  marketplace: ["Marketplace A", "Marketplace A"],
  kategori: ["Fashion", "Fashion"],
  persenLama: [8, "8%", "berubah dari 8% menjadi 15%"],
  persenBaru: [15, "15%", "berubah dari 8% menjadi 15%"],
  tglDiumumkan: ["2026-10-01", "1 Oktober 2026"],
  tglBerlaku: ["2027-01-01", "1 Januari 2027"],
  biayaTetap: [1250, "Rp1.250"],
};

describe("model cadangan", () => {
  const galat = (status: number) => new ApiError({ status, message: "uji" });
  function siapkan(perilaku: (model: string, ke: number) => number | null) {
    const dicoba: string[] = [];
    const panggil = buatPanggilCadangan(async (model) => {
      dicoba.push(model);
      const status = perilaku(model, dicoba.length);
      if (status) throw galat(status);
      return jawab({ text: model });
    }, ["utama", "kedua", "ketiga"], 0);
    return { dicoba, panggil: () => panggil({ contents: [] }) };
  }
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    return () => vi.restoreAllMocks();
  });

  it("pindah saat model penuh, lalu tetap memakai model yang berhasil", async () => {
    const s = siapkan((m) => (m === "utama" ? 503 : null));
    expect((await s.panggil()).text).toBe("kedua");
    await s.panggil();
    expect(s.dicoba).toEqual(["utama", "kedua", "kedua"]);
  });

  it("kembali ke model utama sesudah lima menit", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const s = siapkan((m, ke) => (m === "utama" && ke === 1 ? 429 : null));
    await s.panggil();
    vi.advanceTimersByTime(5 * 60_000 + 1);
    expect((await s.panggil()).text).toBe("utama");
    vi.useRealTimers();
  });

  it("mengulang satu putaran lagi, lalu menyerah", async () => {
    const pulih = siapkan((_m, ke) => (ke <= 3 ? 504 : null));
    expect((await pulih.panggil()).text).toBe("utama");
    const mati = siapkan(() => 503);
    await expect(mati.panggil()).rejects.toMatchObject({ status: 503 });
    expect(mati.dicoba).toHaveLength(6);
  });

  it("key yang salah langsung dilaporkan", async () => {
    const s = siapkan(() => 403);
    await expect(s.panggil()).rejects.toMatchObject({ status: 403 });
    expect(s.dicoba).toEqual(["utama"]);
  });
});

describe("bacaPengumuman", () => {
  it("hasil dan sorotan sama dengan contoh di kontrak", async () => {
    const { ai } = skenario(jawabBacaan(LENGKAP));
    const acuan = await buatAIPalsu({ jedaBaca: 0 }).bacaPengumuman({ teks: TEKS_CONTOH.lengkap });
    expect(await ai.bacaPengumuman({ teks: TEKS_CONTOH.lengkap })).toEqual(acuan);
  });

  it("nilai yang kutipannya tidak ada di teks dibuang", async () => {
    const { ai } = skenario(jawabBacaan(LENGKAP));
    const h = await ai.bacaPengumuman({ teks: TEKS_CONTOH.tanpaTanggal });
    expect(h.kolom).toMatchObject({ persenBaru: 15, tglDiumumkan: null, tglBerlaku: null });
    expect(h.sorotan.some((s) => s.kolom.startsWith("tgl"))).toBe(false);
  });

  it("8% tidak menunjuk ke 18%, angka mengikuti kutipan, dan tanggal mustahil dibuang", async () => {
    const teks = "Promo 18% selesai. Mulai 31 Februari 2027 biaya kategori Alat\ntulis 8% menjadi 2,5%.";
    const { ai } = skenario(
      jawabBacaan({
        kategori: ["Alat tulis", "Alat tulis"],
        persenLama: [8, "8%"],
        persenBaru: [25, "2,5%"],
        tglBerlaku: ["2027-02-31", "31 Februari 2027"],
      }),
    );
    const h = await ai.bacaPengumuman({ teks });
    expect(h.kolom).toMatchObject({ kategori: "Alat tulis", persenLama: 8, persenBaru: 2.5, tglBerlaku: null });
    const lama = h.sorotan.find((s) => s.kolom === "persenLama")!;
    expect(lama.mulai).toBe(teks.indexOf(" 8%") + 1);
  });

  it("bukan pengumuman biaya: semua kolom kosong", async () => {
    const { ai } = skenario(jawabBacaan(LENGKAP, { bukanBiaya: true }));
    const h = await ai.bacaPengumuman({ teks: TEKS_CONTOH.bukanBiaya });
    expect(h.bukanBiaya).toBe(true);
    expect(Object.values(h.kolom).every((v) => v === null)).toBe(true);
    expect(h.sorotan).toEqual([]);
  });

  it("PDF dikirim ke model dan sorotan dihitung dari teks hasil bacaannya", async () => {
    const { ai, permintaan } = skenario(jawabBacaan(LENGKAP, { teks: TEKS_CONTOH.lengkap }));
    const h = await ai.bacaPengumuman({ pdf: { nama: "a.pdf", data: new Uint8Array([37, 80, 68, 70]) } });
    expect(h.teks).toBe(TEKS_CONTOH.lengkap);
    expect(h.sorotan).toHaveLength(7);
    expect(JSON.stringify(permintaan[0].contents)).toContain('"data":"JVBERg=="');
  });

  it("jawaban kosong atau bukan JSON yang benar menjadi error", async () => {
    await expect(skenario(jawab()).ai.bacaPengumuman({ teks: "x" })).rejects.toThrow("AI tidak menjawab");
    await expect(skenario(jawab({ text: "{}" })).ai.bacaPengumuman({ teks: "x" })).rejects.toThrow();
  });
});

describe("jalankanAgen lewat service", () => {
  beforeEach(() => resetDb());

  async function siapkan(): Promise<number> {
    dipakai.ai = buatAIPalsu({ jedaBaca: 0 });
    const baca = await bacaPengumuman(1, { teks: TEKS_CONTOH.lengkap });
    if (!baca.ok) throw new Error(baca.kode);
    const { kolom: k } = await getPeriksa(1, baca.pengumumanId);
    const periksa = await simpanPeriksa(1, baca.pengumumanId, {
      ...k, kategori: k.kategori!, persenBaru: k.persenBaru!, tglBerlaku: k.tglBerlaku!, biayaTetap: k.biayaTetap!,
    });
    if (!periksa.ok) throw new Error("periksa gagal");
    return periksa.analisisId;
  }
  const id = async (nama: string) => (await getRepo().produk.listByToko(1)).find((p) => p.nama === nama)!.id;
  const EMPAT = ["simpan_tarif", "cek_jeda_pemberitahuan", "ambil_produk_terdampak", "hitung_dampak"].map((n) => jawab(alat(n)));

  async function pilihan() {
    return [
      { produkId: await id("Celana chino"), jenisOpsi: "naik_harga", judul: "Naikkan harga celana chino", alasan: "Dengan harga lama, tiap pesanan rugi Rp2.500. Naik Rp7.000 membuatnya untung Rp3.450." },
      { produkId: await id("Kaus kaki"), jenisOpsi: "paket", judul: "Jual kaus kaki dalam paket isi 3", alasan: "Biaya proses Rp1.250 terlalu besar untuk satu pasang." },
      { produkId: await id("Kaos polos katun"), jenisOpsi: "naik_harga", judul: "Naikkan harga kaos polos katun", alasan: "Tiap pesanan rugi Rp250." },
    ];
  }

  it("menyelesaikan enam langkah, dan harga diambil dari opsi", async () => {
    const analisisId = await siapkan();
    const usulan = await pilihan();
    const bawaan = alat("simpan_tarif");
    bawaan.thoughtSignature = "tanda";
    const s = skenario(
      jawab(bawaan),
      ...EMPAT.slice(1),
      jawab(alat("bandingkan_opsi", { produkIds: usulan.map((u) => u.produkId) })),
      // hargaBaru dari model diabaikan.
      jawab(alat("buat_usulan", { usulan: usulan.map((u) => ({ ...u, hargaBaru: 1 })) })),
    );
    dipakai.ai = s.ai;
    await jalankanAnalisis(analisisId);

    expect((await getAnalisis(1, analisisId)).analisis.status).toBe("selesai");
    const { kartu } = await getUsulan(1);
    expect(kartu.map((k) => [k.usulan.judul, k.usulan.hargaBaru, k.usulan.isiPaketBaru])).toEqual([
      ["Naikkan harga celana chino", 102000, 1],
      ["Jual kaus kaki dalam paket isi 3", 36000, 3],
      ["Naikkan harga kaos polos katun", 33000, 1],
    ]);
    // Harga produk belum berubah, dan pesan model dikirim balik utuh.
    expect((await getRepo().produk.get(usulan[0].produkId))!.harga).toBe(95000);
    expect(JSON.stringify(s.permintaan[1].contents)).toContain('"thoughtSignature":"tanda"');
  });

  it("kesalahan model dikembalikan sebagai error lalu bisa diperbaiki", async () => {
    const analisisId = await siapkan();
    const usulan = await pilihan();
    const ids = usulan.map((u) => u.produkId);
    const s = skenario(
      jawab(alat("hitung_dampak")), // terlalu cepat
      ...EMPAT,
      jawab(alat("bandingkan_opsi", { produkIds: ids.slice(1) })), // kurang satu
      jawab(alat("bandingkan_opsi", { produkIds: ids })),
      jawab(alat("buat_usulan", { usulan: usulan.map((u) => ({ ...u, jenisOpsi: "berhenti_jual" })) })),
      jawab(alat("buat_usulan", { usulan: usulan.map((u) => ({ ...u, alasan: "Untung jadi Rp999.999." })) })),
      jawab(alat("buat_usulan", { usulan })),
    );
    dipakai.ai = s.ai;
    await jalankanAnalisis(analisisId);

    expect((await getAnalisis(1, analisisId)).analisis.status).toBe("selesai");
    const riwayat = JSON.stringify(s.permintaan.at(-1)!.contents);
    for (const pesan of ["dipanggil sebelum simpan_tarif", "tepat satu untuk tiap produk rugi", "masih punya opsi yang untung", "Rp999.999"]) {
      expect(riwayat).toContain(pesan);
    }
  });

  it("alasan dengan angka karangan diganti kalimat baku sesudah dua kali ditolak", async () => {
    const analisisId = await siapkan();
    const usulan = (await pilihan()).map((u) => ({ ...u, alasan: "Untung Rp5 juta." }));
    const kirim = () => jawab(alat("buat_usulan", { usulan }));
    dipakai.ai = skenario(
      ...EMPAT,
      jawab(alat("bandingkan_opsi", { produkIds: usulan.map((u) => u.produkId) })),
      kirim(), kirim(), kirim(),
    ).ai;
    await jalankanAnalisis(analisisId);
    const { kartu } = await getUsulan(1);
    expect(kartu[0].usulan.alasan).toBe("Dengan tarif baru, tiap pesanan rugi Rp2.500. Naik Rp7.000 ke Rp102.000");
  });

  it("model gagal di langkah 4, lalu dilanjutkan tanpa mengulang langkah yang selesai", async () => {
    const analisisId = await siapkan();
    dipakai.ai = skenario(...EMPAT.slice(0, 3), new Error("503")).ai;
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await jalankanAnalisis(analisisId);
    log.mockRestore();
    expect((await getAnalisis(1, analisisId)).langkahGagal).toBe(4);

    await cobaLagi(1, analisisId);
    const usulan = await pilihan();
    const s = skenario(
      EMPAT[3],
      jawab(alat("bandingkan_opsi", { produkIds: usulan.map((u) => u.produkId) })),
      jawab(alat("buat_usulan", { usulan })),
    );
    dipakai.ai = s.ai;
    await jalankanAnalisis(analisisId);
    expect((await getAnalisis(1, analisisId)).analisis.status).toBe("selesai");
    expect(JSON.stringify(s.permintaan[0].contents)).toContain("Lanjutkan pekerjaan yang terhenti");
  });

  it("berhenti dengan error kalau model terus salah", async () => {
    const analisisId = await siapkan();
    const s = skenario(...Array.from({ length: 20 }, () => jawab(alat("buat_usulan", { usulan: [] }))));
    dipakai.ai = s.ai;
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await jalankanAnalisis(analisisId);
    log.mockRestore();
    expect(s.permintaan).toHaveLength(12);
    expect((await getAnalisis(1, analisisId)).analisis.status).toBe("gagal");
  });
});
