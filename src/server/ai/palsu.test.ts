import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { NamaFungsi, Produk } from "@/domain/types";
import type { AlatAgen, HasilBandingkanOpsi, HasilHitungDampak, PilihanUsulan } from "./contract";
import { buatAIPalsu, resetSimulasiGagal, TEKS_CONTOH } from "./palsu";

const ai = buatAIPalsu({ jedaBaca: 0, jedaLangkah: 0 });

describe("bacaPengumuman", () => {
  it("teks Lengkap: semua kolom terbaca dan sorotan menunjuk nilainya", async () => {
    const h = await ai.bacaPengumuman({ teks: TEKS_CONTOH.lengkap });
    expect(h.bukanBiaya).toBe(false);
    expect(h.kolom).toEqual({
      marketplace: "Marketplace A",
      kategori: "Fashion",
      persenLama: 8,
      persenBaru: 15,
      tglDiumumkan: "2026-10-01",
      tglBerlaku: "2027-01-01",
      biayaTetap: 1250,
      batasMaksimal: null,
    });
    expect(h.sorotan.map((s) => [s.kolom, h.teks.slice(s.mulai, s.selesai)])).toEqual([
      ["marketplace", "Marketplace A"],
      ["tglDiumumkan", "1 Oktober 2026"],
      ["tglBerlaku", "1 Januari 2027"],
      ["kategori", "Fashion"],
      ["persenLama", "8%"],
      ["persenBaru", "15%"],
      ["biayaTetap", "Rp1.250"],
    ]);
    // Indeks ini juga tertulis di docs/kontrak-ai.md.
    expect(h.sorotan.map((s) => [s.mulai, s.selesai])).toEqual([
      [15, 28], [58, 72], [146, 160], [178, 185], [219, 221], [230, 233], [278, 285],
    ]);
  });

  it("teks Tanpa tanggal: kedua tanggal null, tidak ditebak", async () => {
    const h = await ai.bacaPengumuman({ teks: TEKS_CONTOH.tanpaTanggal });
    expect(h.bukanBiaya).toBe(false);
    expect(h.kolom).toMatchObject({ kategori: "Fashion", persenLama: 8, persenBaru: 15, biayaTetap: 1250 });
    expect(h.kolom.tglDiumumkan).toBeNull();
    expect(h.kolom.tglBerlaku).toBeNull();
    for (const s of h.sorotan) expect(h.teks.slice(s.mulai, s.selesai)).not.toMatch(/^\s|\s$/);
  });

  it("teks Bukan soal biaya: bukanBiaya true dan kolom kosong", async () => {
    const h = await ai.bacaPengumuman({ teks: TEKS_CONTOH.bukanBiaya });
    expect(h.bukanBiaya).toBe(true);
    expect(Object.values(h.kolom).every((v) => v === null)).toBe(true);
    expect(h.sorotan).toEqual([]);
  });

  it("pengumuman Marketplace B, kategori dua kata, dan batas maksimal", async () => {
    const teks =
      "Kepada penjual Marketplace B,\n\nMulai 1 November 2026, biaya administrasi kategori Alat tulis turun dari 6% menjadi 5% dari harga jual, maksimal Rp10.000 per pesanan. Biaya proses pesanan Rp1.000 per pesanan.\n\nDiumumkan 1 Agustus 2026.";
    const h = await ai.bacaPengumuman({ teks });
    expect(h.kolom).toEqual({
      marketplace: "Marketplace B",
      kategori: "Alat tulis",
      persenLama: 6,
      persenBaru: 5,
      tglDiumumkan: "2026-08-01",
      tglBerlaku: "2026-11-01",
      biayaTetap: 1000,
      batasMaksimal: 10000,
    });
  });

  it("contoh di README: kata depan sesudah kategori tidak ikut terbaca", async () => {
    const teks =
      "Mulai 1 Januari 2027, biaya administrasi kategori Fashion di\nMarketplace A berubah dari 8% menjadi 15% dari harga jual.\nBiaya proses pesanan tetap Rp1.250 per pesanan.\nDiumumkan 1 Oktober 2026.";
    const h = await ai.bacaPengumuman({ teks });
    expect(h.kolom).toEqual({
      marketplace: "Marketplace A",
      kategori: "Fashion",
      persenLama: 8,
      persenBaru: 15,
      tglDiumumkan: "2026-10-01",
      tglBerlaku: "2027-01-01",
      biayaTetap: 1250,
      batasMaksimal: null,
    });
  });

  it("PDF tanpa teks dibaca sebagai contoh Lengkap", async () => {
    const h = await ai.bacaPengumuman({ pdf: { nama: "a.pdf", data: new Uint8Array([1]) } });
    expect(h.teks).toBe(TEKS_CONTOH.lengkap);
    expect(h.kolom.persenBaru).toBe(15);
  });
});

const produk = (id: number, nama: string, harga: number): Produk => ({
  id,
  tokoId: 1,
  nama,
  kategori: "Fashion",
  modal: 0,
  harga,
  isiPaket: 1,
  gambar: null,
  aktif: true,
});

function alatPalsu(jumlahRugi: "tiga" | "nol") {
  const panggilan: NamaFungsi[] = [];
  let dikirim: { bandingkan?: number[]; usulan?: PilihanUsulan[] } = {};
  const dampak: HasilHitungDampak =
    jumlahRugi === "tiga"
      ? {
          persenLama: 8,
          persenBaru: 15,
          jumlahRugi: 3,
          dampak: [
            { produkId: 1, nama: "Celana chino", untungLama: 4150, untungBaru: -2500, rugi: true },
            { produkId: 2, nama: "Kaus kaki", untungLama: 290, untungBaru: -550, rugi: true },
            { produkId: 3, nama: "Kaos polos katun", untungLama: 1850, untungBaru: -250, rugi: true },
            { produkId: 4, nama: "Kemeja flanel", untungLama: 11150, untungBaru: 2750, rugi: false },
          ],
        }
      : { persenLama: 8, persenBaru: 15, jumlahRugi: 0, dampak: [] };
  const opsi = (jenis: "naik_harga" | "paket" | "berhenti_jual", hargaBaru: number, untungBaru: number, isi = 1) => ({
    jenisOpsi: jenis,
    tersedia: true,
    hargaBaru,
    isiPaketBaru: isi,
    untungBaru,
    catatan: "",
  });
  const bandingkan: HasilBandingkanOpsi = {
    perProduk: [
      { produkId: 1, nama: "Celana chino", untungBaruSekarang: -2500, opsi: [opsi("naik_harga", 102000, 3450), opsi("paket", 285000, -5000, 3)] },
      { produkId: 2, nama: "Kaus kaki", untungBaruSekarang: -550, opsi: [opsi("naik_harga", 13000, 300), opsi("paket", 36000, 850, 3)] },
      {
        produkId: 3,
        nama: "Kaos polos katun",
        untungBaruSekarang: -250,
        opsi: [opsi("naik_harga", 33000, 2300), { ...opsi("paket", 90000, 9999, 3), tersedia: false }],
      },
    ],
  };
  const alat: AlatAgen = {
    async simpan_tarif() {
      panggilan.push("simpan_tarif");
      return {
        tarif: { id: 1, pengumumanId: 1, kategori: "Fashion", persenLama: 8, persenBaru: 15, biayaTetap: 1250, batasMaksimal: null },
      };
    },
    async cek_jeda_pemberitahuan() {
      panggilan.push("cek_jeda_pemberitahuan");
      return { hari: 92, memenuhiTigaBulan: true };
    },
    async ambil_produk_terdampak() {
      panggilan.push("ambil_produk_terdampak");
      return {
        kategori: "Fashion",
        totalProduk: 20,
        terdampak: [produk(1, "Celana chino", 95000), produk(2, "Kaus kaki", 12000), produk(3, "Kaos polos katun", 30000), produk(4, "Kemeja flanel", 120000)],
      };
    },
    async hitung_dampak() {
      panggilan.push("hitung_dampak");
      return dampak;
    },
    async bandingkan_opsi({ produkIds }) {
      panggilan.push("bandingkan_opsi");
      dikirim.bandingkan = produkIds;
      return jumlahRugi === "tiga" ? bandingkan : { perProduk: [] };
    },
    async buat_usulan({ usulan }) {
      panggilan.push("buat_usulan");
      dikirim.usulan = usulan;
      return { usulan: [] };
    },
  };
  return { alat, panggilan, dikirim: () => dikirim, reset: () => (dikirim = {}) };
}

describe("jalankanAgen", () => {
  beforeEach(() => resetSimulasiGagal());
  afterEach(() => {
    delete process.env.AI_PALSU_GAGAL_LANGKAH;
  });

  it("memanggil 6 alat berurutan dan menyusun usulan seperti contoh spec", async () => {
    const a = alatPalsu("tiga");
    await ai.jalankanAgen({ analisisId: 1, selesai: {} }, a.alat);
    expect(a.panggilan).toEqual([
      "simpan_tarif",
      "cek_jeda_pemberitahuan",
      "ambil_produk_terdampak",
      "hitung_dampak",
      "bandingkan_opsi",
      "buat_usulan",
    ]);
    expect(a.dikirim().bandingkan).toEqual([1, 2, 3]);
    expect(a.dikirim().usulan).toEqual([
      {
        produkId: 1,
        jenisOpsi: "naik_harga",
        hargaBaru: 102000,
        isiPaketBaru: 1,
        judul: "Naikkan harga celana chino",
        alasan: "Dengan harga lama, tiap pesanan rugi Rp2.500. Naik Rp7.000 cukup untuk mendekati untung semula.",
      },
      {
        produkId: 2,
        jenisOpsi: "paket",
        hargaBaru: 36000,
        isiPaketBaru: 3,
        judul: "Jual kaus kaki dalam paket isi 3",
        alasan: "Biaya proses Rp1.250 terlalu besar untuk satu pasang. Dalam paket, biaya itu hanya kena sekali.",
      },
      {
        produkId: 3,
        jenisOpsi: "naik_harga",
        hargaBaru: 33000,
        isiPaketBaru: 1,
        judul: "Naikkan harga kaos polos katun",
        alasan: "Dengan harga lama, tiap pesanan rugi Rp250. Naik Rp3.000 membuat produk ini untung lagi.",
      },
    ]);
  });

  it("tanpa produk rugi, buat_usulan dipanggil dengan daftar kosong", async () => {
    const a = alatPalsu("nol");
    await ai.jalankanAgen({ analisisId: 1, selesai: {} }, a.alat);
    expect(a.dikirim().bandingkan).toEqual([]);
    expect(a.dikirim().usulan).toEqual([]);
  });

  it("gagal sekali di langkah N lalu bisa dilanjutkan dari konteks.selesai", async () => {
    process.env.AI_PALSU_GAGAL_LANGKAH = "4";
    const a = alatPalsu("tiga");
    await expect(ai.jalankanAgen({ analisisId: 1, selesai: {} }, a.alat)).rejects.toThrow("AI tidak menjawab");
    expect(a.panggilan).toEqual(["simpan_tarif", "cek_jeda_pemberitahuan", "ambil_produk_terdampak"]);

    const b = alatPalsu("tiga");
    const sebelumnya = alatPalsu("tiga");
    const selesai = {
      simpan_tarif: await sebelumnya.alat.simpan_tarif(),
      cek_jeda_pemberitahuan: await sebelumnya.alat.cek_jeda_pemberitahuan(),
      ambil_produk_terdampak: await sebelumnya.alat.ambil_produk_terdampak(),
    };
    await ai.jalankanAgen({ analisisId: 1, selesai }, b.alat);
    expect(b.panggilan).toEqual(["hitung_dampak", "bandingkan_opsi", "buat_usulan"]);
    expect(b.dikirim().usulan).toHaveLength(3);
  });
});
