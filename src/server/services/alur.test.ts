import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resetSimulasiGagal, TEKS_CONTOH } from "@/server/ai/palsu";
import type { Sesi } from "@/server/auth";
import { getRepo } from "@/server/repo";
import { resetDb } from "@/server/repo/memory";
import { mulaiDemo, masuk } from "./akun";
import { cobaLagi, getAnalisis, jalankanAnalisis } from "./analisis";
import { TidakDitemukan } from "./galat";
import { bacaPengumuman, getPeriksa, listPengumuman, PESAN_MASIH_DIHITUNG, simpanPeriksa } from "./pengumuman";
import { listProduk, tambahProduk } from "./produk";
import { getRingkasan } from "./ringkasan";
import { ajukanHargaLama, getToko } from "./toko";
import { getUsulan, PESAN_USULAN_BASI, setujuiUsulan, tolakUsulan, ubahPilihan } from "./usulan";

vi.mock("@/server/ai", async () => {
  const { buatAIPalsu } = await import("@/server/ai/palsu");
  const ai = buatAIPalsu({ jedaBaca: 0, jedaLangkah: 0 });
  return { getAI: () => ai };
});

const SESI: Sesi = { akunId: 1, tokoId: 1, namaTampil: "Pemilik toko" };

beforeEach(() => {
  resetDb();
  resetSimulasiGagal();
  delete process.env.AI_PALSU_GAGAL_LANGKAH;
});
afterEach(() => {
  delete process.env.AI_PALSU_GAGAL_LANGKAH;
});

async function harga(nama: string, tokoId = 1): Promise<number> {
  const p = (await getRepo().produk.listByToko(tokoId)).find((x) => x.nama === nama);
  if (!p) throw new Error(`produk ${nama} tidak ada`);
  return p.harga;
}

/** Baca teks Lengkap, periksa, dan buat analisis (agen belum dijalankan). */
async function siapkanAnalisis(tokoId = 1): Promise<{ pengumumanId: number; analisisId: number }> {
  const baca = await bacaPengumuman(tokoId, { teks: TEKS_CONTOH.lengkap });
  if (!baca.ok) throw new Error(baca.kode);
  const { kolom } = await getPeriksa(tokoId, baca.pengumumanId);
  const periksa = await simpanPeriksa(tokoId, baca.pengumumanId, {
    marketplace: kolom.marketplace,
    kategori: kolom.kategori!,
    persenLama: kolom.persenLama,
    persenBaru: kolom.persenBaru!,
    tglDiumumkan: kolom.tglDiumumkan,
    tglBerlaku: kolom.tglBerlaku!,
    biayaTetap: kolom.biayaTetap!,
    batasMaksimal: kolom.batasMaksimal,
  });
  if (!periksa.ok) throw new Error(JSON.stringify(periksa.errorKolom));
  return { pengumumanId: baca.pengumumanId, analisisId: periksa.analisisId };
}

describe("alur penuh", () => {
  it("baca, periksa, hitung, setujui, ubah pilihan", async () => {
    const { pengumumanId, analisisId } = await siapkanAnalisis();
    const periksa = await getPeriksa(1, pengumumanId);
    expect(periksa.pengumuman.status).toBe("diperiksa");
    expect(periksa.jeda).toEqual({ hari: 92, memenuhiTigaBulan: true });

    await jalankanAnalisis(analisisId);
    const detail = await getAnalisis(1, analisisId);
    expect(detail.analisis.status).toBe("selesai");
    expect(detail.langkahGagal).toBeNull();
    expect(detail.langkah.map((l) => l.ringkasan)).toEqual([
      "Fashion 8% ke 15%",
      "92 hari, memenuhi tiga bulan",
      "5 dari 20 produk",
      "3 rugi, 2 masih untung",
      "4 pilihan dibandingkan",
      "3 usulan siap",
    ]);
    expect(detail.jumlahUsulan).toBe(3);
    expect(detail.produk.map((p) => [p.produk.nama, p.batangLama?.untung, p.batangBaru?.untung])).toEqual([
      ["Celana chino", 4150, -2500],
      ["Kaus kaki", 290, -550],
      ["Kaos polos katun", 1850, -250],
      ["Kemeja flanel", 11150, 2750],
      ["Topi kanvas", 10150, 7000],
    ]);
    expect((await getRepo().pengumuman.get(pengumumanId))?.status).toBe("dihitung");

    const data = await getUsulan(1);
    expect(data.analisisId).toBe(analisisId);
    expect(data.jumlahMenunggu).toBe(3);
    expect(
      data.kartu.map((k) => [k.produk.nama, k.usulan.jenisOpsi, k.usulan.hargaBaru, k.usulan.isiPaketBaru, k.untungBaru]),
    ).toEqual([
      ["Celana chino", "naik_harga", 102000, 1, 3450],
      ["Kaus kaki", "paket", 36000, 3, 850],
      ["Kaos polos katun", "naik_harga", 33000, 1, 2300],
    ]);
    expect(data.ringkasanLangkah.map((b) => b.teks)).toEqual([
      "Menyimpan tarif baru",
      "Mengecek jeda: 92 hari",
      "Menemukan 5 produk terdampak",
      "Menemukan 3 produk yang rugi",
      "Membandingkan 4 pilihan per produk",
      "Menyusun 3 usulan",
    ]);
    expect(await harga("Celana chino")).toBe(95000);

    const chino = data.kartu[0].usulan.id;
    expect(await setujuiUsulan(SESI, chino, 102000)).toEqual({ ok: true });
    expect(await harga("Celana chino")).toBe(102000);
    expect(await setujuiUsulan(SESI, chino, 102000)).toMatchObject({ ok: false });

    let toko = await getToko(1);
    expect(toko.jumlahBerubah).toBe(1);
    expect(toko.kartu.find((k) => k.produk.nama === "Celana chino")).toMatchObject({ baru: true, hargaLama: 95000 });
    expect(toko.riwayat).toHaveLength(1);
    expect(toko.riwayat[0]).toMatchObject({
      hargaLama: 95000,
      hargaBaru: 102000,
      oleh: "Pemilik toko",
      jenis: "perubahan",
      bisaDiajukan: true,
      menunggu: false,
    });
    expect(toko.masihRugi.map((m) => [m.produk.nama, m.rugi])).toEqual([
      ["Kaus kaki", 550],
      ["Kaos polos katun", 250],
    ]);
    const kartuSetuju = (await getUsulan(1)).kartu[0];
    expect(kartuSetuju.keputusan).toMatchObject({ keputusan: "setuju", hargaFinal: 102000, oleh: "Pemilik toko" });

    expect(await ubahPilihan(SESI, chino)).toEqual({ ok: true });
    expect(await harga("Celana chino")).toBe(95000);
    toko = await getToko(1);
    expect(toko.jumlahBerubah).toBe(0);
    expect(toko.riwayat.map((r) => r.jenis)).toEqual(["pembatalan", "perubahan"]);
    expect(toko.riwayat.every((r) => !r.bisaDiajukan)).toBe(true);
  });

  it("tolak tidak mengubah harga, dan ubah pilihan mengembalikan ke menunggu", async () => {
    const { analisisId } = await siapkanAnalisis();
    await jalankanAnalisis(analisisId);
    const kaus = (await getUsulan(1)).kartu[1];
    expect(await tolakUsulan(SESI, kaus.usulan.id)).toEqual({ ok: true });
    expect(await harga("Kaus kaki")).toBe(12000);
    const data = await getUsulan(1);
    expect(data.kartu[1].keputusan).toMatchObject({ keputusan: "tolak", hargaFinal: 12000 });
    expect(data.jumlahDiputuskan).toBe(1);
    expect((await getToko(1)).riwayat).toHaveLength(0);
    expect(await ubahPilihan(SESI, kaus.usulan.id)).toEqual({ ok: true });
    expect((await getUsulan(1)).jumlahMenunggu).toBe(3);
  });

  it("harga final yang tidak sah ditolak tanpa mengubah harga", async () => {
    const chino = (await getUsulan(1)).kartu[0].usulan.id;
    for (const h of [0, -5, 1.5, Number.NaN, 2_000_000_000]) {
      expect(await setujuiUsulan(SESI, chino, h)).toMatchObject({ ok: false });
    }
    expect(await harga("Celana chino")).toBe(95000);
    // Seller boleh menyetujui harga yang masih rugi.
    expect(await setujuiUsulan(SESI, chino, 96000)).toEqual({ ok: true });
    expect(await harga("Celana chino")).toBe(96000);
  });
});

describe("kepemilikan", () => {
  it("toko lain tidak bisa membaca atau memutuskan data toko 1", async () => {
    const akun2 = await mulaiDemo();
    const sesi2: Sesi = { akunId: akun2.id, tokoId: akun2.tokoId, namaTampil: akun2.namaTampil };
    expect(akun2.tokoId).not.toBe(1);
    const usulanToko1 = (await getUsulan(1)).kartu[0].usulan.id;

    await expect(setujuiUsulan(sesi2, usulanToko1, 102000)).rejects.toBeInstanceOf(TidakDitemukan);
    await expect(tolakUsulan(sesi2, usulanToko1)).rejects.toBeInstanceOf(TidakDitemukan);
    await expect(ubahPilihan(sesi2, usulanToko1)).rejects.toBeInstanceOf(TidakDitemukan);
    await expect(getAnalisis(sesi2.tokoId, 1)).rejects.toBeInstanceOf(TidakDitemukan);
    await expect(getPeriksa(sesi2.tokoId, 1)).rejects.toBeInstanceOf(TidakDitemukan);
    await expect(cobaLagi(sesi2.tokoId, 1)).rejects.toBeInstanceOf(TidakDitemukan);
    await expect(
      simpanPeriksa(sesi2.tokoId, 1, { kategori: "Fashion", persenBaru: 15, tglBerlaku: "2027-01-01", biayaTetap: 1250 }),
    ).rejects.toBeInstanceOf(TidakDitemukan);
    expect(await harga("Celana chino")).toBe(95000);

    // Toko demo punya salinan datanya sendiri.
    expect((await getUsulan(sesi2.tokoId)).kartu.map((k) => k.usulan.id)).not.toContain(usulanToko1);
    expect((await listProduk(sesi2.tokoId)).produk).toHaveLength(20);
  });

  it("riwayat toko lain tidak bisa diajukan", async () => {
    const chino = (await getUsulan(1)).kartu[0].usulan.id;
    await setujuiUsulan(SESI, chino, 102000);
    const riwayatId = (await getToko(1)).riwayat[0].id;
    const akun2 = await mulaiDemo();
    await expect(ajukanHargaLama(akun2.tokoId, riwayatId)).rejects.toBeInstanceOf(TidakDitemukan);
  });
});

describe("gagal lalu coba lagi", () => {
  it("berhenti di langkah 4, lalu lanjut tanpa mengulang langkah 1-3", async () => {
    process.env.AI_PALSU_GAGAL_LANGKAH = "4";
    const { analisisId } = await siapkanAnalisis();
    await jalankanAnalisis(analisisId);

    let detail = await getAnalisis(1, analisisId);
    expect(detail.analisis.status).toBe("gagal");
    expect(detail.langkahGagal).toBe(4);
    expect(detail.langkah.map((l) => l.status)).toEqual(["selesai", "selesai", "selesai", "gagal", "menunggu", "menunggu"]);
    const waktuLangkah1 = detail.langkah[0].waktu;

    const dijadwalkan: Array<() => Promise<void>> = [];
    expect(await cobaLagi(1, analisisId, (t) => dijadwalkan.push(t))).toEqual({ ok: true });
    expect((await getAnalisis(1, analisisId)).analisis.status).toBe("berjalan");
    expect(dijadwalkan).toHaveLength(1);
    await dijadwalkan[0]();

    detail = await getAnalisis(1, analisisId);
    expect(detail.analisis.status).toBe("selesai");
    expect(detail.langkah.every((l) => l.status === "selesai")).toBe(true);
    expect(detail.langkah[0].waktu).toBe(waktuLangkah1);
    expect(detail.jumlahUsulan).toBe(3);
    expect(await cobaLagi(1, analisisId)).toMatchObject({ ok: false });
  });
});

describe("ajukan harga lama", () => {
  it("membuat usulan kembalikan yang setelah disetujui mengembalikan harga", async () => {
    const chino = (await getUsulan(1)).kartu[0].usulan.id;
    await setujuiUsulan(SESI, chino, 102000);
    const riwayatId = (await getToko(1)).riwayat[0].id;

    const hasil = await ajukanHargaLama(1, riwayatId);
    expect(hasil.ok).toBe(true);
    expect(await harga("Celana chino")).toBe(102000);
    expect(await ajukanHargaLama(1, riwayatId)).toMatchObject({ ok: false });
    expect((await getToko(1)).riwayat[0]).toMatchObject({ menunggu: true, bisaDiajukan: false });

    const kartu = (await getUsulan(1)).kartu.find((k) => k.usulan.jenisOpsi === "kembalikan");
    expect(kartu).toBeDefined();
    expect(kartu!.usulan).toMatchObject({
      analisisId: null,
      judul: "Kembalikan harga celana chino",
      alasan: "Diajukan dari riwayat harga.",
      hargaLama: 102000,
      hargaBaru: 95000,
      status: "menunggu",
    });
    expect(kartu!.hargaBisaDiubah).toBe(false);

    // Harga yang dikirim diabaikan untuk usulan kembalikan.
    expect(await setujuiUsulan(SESI, kartu!.usulan.id, 1)).toEqual({ ok: true });
    expect(await harga("Celana chino")).toBe(95000);
    const toko = await getToko(1);
    expect(toko.riwayat).toHaveLength(2);
    expect(toko.riwayat[0]).toMatchObject({ hargaLama: 102000, hargaBaru: 95000, jenis: "perubahan" });
    // Kartu kembalikan yang sudah diputuskan tetap tampil.
    expect((await getUsulan(1)).kartu.some((k) => k.usulan.id === kartu!.usulan.id)).toBe(true);
  });

  it("ditolak kalau harga produk sudah berubah lagi", async () => {
    const chino = (await getUsulan(1)).kartu[0].usulan.id;
    await setujuiUsulan(SESI, chino, 102000);
    const riwayatId = (await getToko(1)).riwayat[0].id;
    await ubahPilihan(SESI, chino);
    expect(await ajukanHargaLama(1, riwayatId)).toMatchObject({ ok: false });
  });
});

describe("baca pengumuman", () => {
  it("teks bukan biaya tidak menyimpan apa pun", async () => {
    const sebelum = (await getRepo().pengumuman.listByToko(1)).length;
    expect(await bacaPengumuman(1, { teks: TEKS_CONTOH.bukanBiaya })).toEqual({ ok: false, kode: "bukan_biaya" });
    expect((await getRepo().pengumuman.listByToko(1)).length).toBe(sebelum);
  });

  it("menolak input kosong, terlalu panjang, dan PDF palsu", async () => {
    expect(await bacaPengumuman(1, { teks: "   " })).toEqual({ ok: false, kode: "kosong" });
    expect(await bacaPengumuman(1, { teks: "a".repeat(20_001) })).toEqual({ ok: false, kode: "terlalu_panjang" });
    const palsu = new TextEncoder().encode("bukan pdf");
    expect(await bacaPengumuman(1, { pdf: { nama: "x.pdf", data: palsu } })).toEqual({
      ok: false,
      kode: "pdf_tidak_valid",
    });
    const besar = new Uint8Array(5 * 1024 * 1024 + 1);
    besar.set(new TextEncoder().encode("%PDF-"));
    expect(await bacaPengumuman(1, { pdf: { nama: "x.pdf", data: besar } })).toEqual({
      ok: false,
      kode: "pdf_terlalu_besar",
    });
    const pdf = new TextEncoder().encode("%PDF-1.4 isi");
    expect(await bacaPengumuman(1, { pdf: { nama: "x.pdf", data: pdf } })).toMatchObject({ ok: true });
  });

  it("teks tanpa tanggal disimpan dengan tanggal kosong, dan periksa mewajibkan tanggal berlaku", async () => {
    const baca = await bacaPengumuman(1, { teks: TEKS_CONTOH.tanpaTanggal });
    if (!baca.ok) throw new Error(baca.kode);
    const { kolom, jeda } = await getPeriksa(1, baca.pengumumanId);
    expect(kolom).toMatchObject({ kategori: "Fashion", persenLama: 8, persenBaru: 15, tglBerlaku: null, biayaTetap: 1250 });
    expect(jeda).toBeNull();

    const gagal = await simpanPeriksa(1, baca.pengumumanId, {
      kategori: "",
      persenBaru: null as unknown as number,
      tglBerlaku: "2027-02-30",
      biayaTetap: -1,
    });
    expect(gagal.ok).toBe(false);
    if (!gagal.ok) expect(Object.keys(gagal.errorKolom).sort()).toEqual(["biayaTetap", "kategori", "persenBaru", "tglBerlaku"]);
    expect((await getPeriksa(1, baca.pengumumanId)).pengumuman.status).toBe("dibaca");

    const ok = await simpanPeriksa(1, baca.pengumumanId, {
      kategori: "Fashion",
      persenLama: 8,
      persenBaru: 15,
      tglBerlaku: "2027-01-01",
      biayaTetap: 1250,
    });
    expect(ok.ok).toBe(true);
    if (!ok.ok) return;
    await jalankanAnalisis(ok.analisisId);
    const detail = await getAnalisis(1, ok.analisisId);
    expect(detail.langkah[1].ringkasan).toBe("Tanggal tidak lengkap");
    expect(detail.analisis.status).toBe("selesai");
  });
});

describe("tampilan lain", () => {
  it("ringkasan memakai pengumuman terbaru dengan tarif", async () => {
    const r = await getRingkasan(1);
    expect(r).toMatchObject({
      namaToko: "Toko Contoh",
      marketplace: "Marketplace A",
      kategori: "Fashion",
      persenLama: 8,
      persenBaru: 15,
      tglBerlaku: "2027-01-01",
      jumlahRugi: 3,
      jumlahTerdampak: 5,
      totalProduk: 20,
      tujuanTombol: "/usulan",
    });
    expect(r.baris[0]).toMatchObject({
      untungSekarang: 4150,
      batangBaru: { potongan: 14250, biayaProses: 1250, untung: -2500 },
    });
  });

  it("daftar pengumuman memberi judul dan status", async () => {
    const daftar = await listPengumuman(1);
    expect(daftar.map((d) => [d.judul, d.keterangan, d.label, d.nada, d.href])).toEqual([
      ["Fashion naik ke 15%", "Marketplace A, berlaku 1 Januari 2027", "3 usulan menunggu", "merah", "/usulan"],
      ["Alat tulis turun ke 5%", "Marketplace B, berlaku 1 November 2026", "Tidak ada produk rugi", "biasa", "/usulan"],
    ]);
  });

  it("produk: daftar dengan terjual, tambah dengan validasi", async () => {
    const awal = await listProduk(1);
    expect(awal.kategori).toEqual(["Fashion", "Rumah tangga", "Kecantikan", "Alat tulis"]);
    expect(awal.produk[0]).toMatchObject({ nama: "Celana chino", terjual: 41 });

    const salah = await tambahProduk(1, { nama: "  ", kategori: "", harga: 0, modal: 1.5 });
    expect(salah.ok).toBe(false);
    if (!salah.ok) expect(Object.keys(salah.errorKolom).sort()).toEqual(["harga", "kategori", "modal", "nama"]);

    const ok = await tambahProduk(1, { nama: " Jaket hoodie ", kategori: "Fashion", harga: 150000, modal: 110000 });
    expect(ok.ok).toBe(true);
    const akhir = await listProduk(1);
    expect(akhir.produk.at(-1)).toMatchObject({ nama: "Jaket hoodie", terjual: 0, isiPaket: 1, aktif: true });
  });

  it("masuk dengan sandi seed", async () => {
    expect((await masuk("DEMO@jagamargin.id", "demo12345"))?.tokoId).toBe(1);
    expect(await masuk("demo@jagamargin.id", "salah")).toBeNull();
    expect(await masuk("tidak@ada.id", "demo12345")).toBeNull();
  });
});

describe("regresi review", () => {
  const INPUT_PERIKSA = {
    marketplace: "Marketplace A",
    kategori: "Fashion",
    persenLama: 8,
    persenBaru: 15,
    tglDiumumkan: "2026-10-01",
    tglBerlaku: "2027-01-01",
    biayaTetap: 1250,
  };

  async function produkBernama(nama: string) {
    return (await getRepo().produk.listByToko(1)).find((p) => p.nama === nama)!;
  }

  it("usulan basi ditolak dengan pesan jelas dan harga tidak berubah", async () => {
    const data = await getUsulan(1);
    const chino = data.kartu[0];
    const kedua = await getRepo().usulan.tambah({
      analisisId: data.analisisId,
      produkId: chino.produk.id,
      jenisOpsi: "naik_harga",
      judul: "Naikkan harga celana chino",
      alasan: "x",
      hargaLama: 95000,
      hargaBaru: 101000,
      isiPaketLama: 1,
      isiPaketBaru: 1,
    });
    expect(await setujuiUsulan(SESI, chino.usulan.id, 102000)).toEqual({ ok: true });
    expect(await setujuiUsulan(SESI, kedua.id, 101000)).toEqual({ ok: false, error: PESAN_USULAN_BASI });
    expect(await harga("Celana chino")).toBe(102000);
    expect((await getRepo().usulan.get(kedua.id))!.status).toBe("menunggu");
  });

  it("usulan.hargaBaru tetap angka AI; kartu memakai harga final dari persetujuan", async () => {
    const chino = (await getUsulan(1)).kartu[0];
    expect(await setujuiUsulan(SESI, chino.usulan.id, 104000)).toEqual({ ok: true });
    const kartu = (await getUsulan(1)).kartu[0];
    expect(kartu.usulan.hargaBaru).toBe(102000);
    expect(kartu.keputusan).toMatchObject({ keputusan: "setuju", hargaFinal: 104000 });
  });

  it("berhenti jual memakai harga sekarang dan tetap tampil di toko dengan label", async () => {
    const data = await getUsulan(1);
    const flanel = await produkBernama("Kemeja flanel");
    const u = await getRepo().usulan.tambah({
      analisisId: data.analisisId,
      produkId: flanel.id,
      jenisOpsi: "berhenti_jual",
      judul: "Berhenti jual kemeja flanel",
      alasan: "x",
      hargaLama: flanel.harga,
      hargaBaru: 1,
      isiPaketLama: 1,
      isiPaketBaru: 1,
    });
    expect(await setujuiUsulan(SESI, u.id, 5)).toEqual({ ok: true });
    const sesudah = await produkBernama("Kemeja flanel");
    expect(sesudah).toMatchObject({ harga: flanel.harga, aktif: false });

    const toko = await getToko(1);
    expect(toko.kartu.find((k) => k.produk.id === flanel.id)).toMatchObject({ baru: true, berhentiJual: true });
    expect(toko.jumlahBerubah).toBe(1);
    expect(toko.masihRugi.some((m) => m.produk.id === flanel.id)).toBe(false);
  });

  it("ajukan harga lama hanya dari riwayat terakhir produk itu", async () => {
    const chino = (await getUsulan(1)).kartu[0].usulan.id;
    await setujuiUsulan(SESI, chino, 102000);
    const pertama = (await getToko(1)).riwayat[0].id;
    await ubahPilihan(SESI, chino);
    await setujuiUsulan(SESI, chino, 102000);
    const toko = await getToko(1);
    const terakhir = toko.riwayat[0].id;
    expect(toko.riwayat.find((r) => r.id === pertama)?.bisaDiajukan).toBe(false);
    // Harga sekarang sama dengan hasil baris pertama, tetapi baris itu bukan yang terakhir.
    expect(await ajukanHargaLama(1, pertama)).toMatchObject({ ok: false });
    expect(await ajukanHargaLama(1, terakhir)).toMatchObject({ ok: true });
  });

  it("dua pengajuan bersamaan hanya membuat satu usulan kembalikan", async () => {
    const chino = (await getUsulan(1)).kartu[0].usulan.id;
    await setujuiUsulan(SESI, chino, 102000);
    const riwayatId = (await getToko(1)).riwayat[0].id;
    const hasil = await Promise.all([ajukanHargaLama(1, riwayatId), ajukanHargaLama(1, riwayatId)]);
    expect(hasil.filter((h) => h.ok)).toHaveLength(1);
    expect(hasil.find((h) => !h.ok)).toMatchObject({
      error: "Harga lama produk ini sudah diajukan dan menunggu persetujuan.",
    });
    const kembalikan = (await getRepo().usulan.listByToko(1)).filter(
      (u) => u.jenisOpsi === "kembalikan" && u.status === "menunggu",
    );
    expect(kembalikan).toHaveLength(1);
  });

  it("periksa ulang ditolak selama hitungan masih berjalan", async () => {
    const { pengumumanId } = await siapkanAnalisis();
    const hasil = await simpanPeriksa(1, pengumumanId, INPUT_PERIKSA);
    expect(hasil).toEqual({ ok: false, errorKolom: {}, error: PESAN_MASIH_DIHITUNG });
  });

  it("periksa ulang pengumuman yang sudah dihitung membuang usulan menunggu lama", async () => {
    const data = await getUsulan(1);
    const lama = data.kartu.map((k) => k.usulan.id);
    expect(lama).toHaveLength(3);
    const hasil = await simpanPeriksa(1, data.pengumumanId!, INPUT_PERIKSA);
    expect(hasil.ok).toBe(true);
    for (const id of lama) expect(await getRepo().usulan.get(id)).toBeNull();
    await expect(setujuiUsulan(SESI, lama[0], 102000)).rejects.toBeInstanceOf(TidakDitemukan);
    expect(await harga("Celana chino")).toBe(95000);
  });

  it("tanggal berlaku sebelum tanggal diumumkan ditolak per kolom", async () => {
    const pengumumanId = (await getUsulan(1)).pengumumanId!;
    const hasil = await simpanPeriksa(1, pengumumanId, { ...INPUT_PERIKSA, tglDiumumkan: "2027-02-01" });
    expect(hasil).toMatchObject({
      ok: false,
      errorKolom: { tglBerlaku: "Tanggal berlaku tidak boleh sebelum tanggal diumumkan." },
    });
    expect(await simpanPeriksa(1, pengumumanId, { ...INPUT_PERIKSA, tglDiumumkan: "2027-01-01" })).toMatchObject({
      ok: true,
    });
  });
});
