import { describe, expect, it } from "vitest";
import type { TarifBiaya, TarifHitung } from "./types";
import { hitungUntung, tarifDari, titikImpas } from "./uang";

const lama: TarifHitung = { persen: 8, biayaTetap: 1250, batasMaksimal: null };
const baru: TarifHitung = { persen: 15, biayaTetap: 1250, batasMaksimal: null };

const produkSpec = [
  { nama: "Celana chino", harga: 95000, modal: 82000, lama: 4150, baru: -2500 },
  { nama: "Kaus kaki", harga: 12000, modal: 9500, lama: 290, baru: -550 },
  { nama: "Kaos polos katun", harga: 30000, modal: 24500, lama: 1850, baru: -250 },
  { nama: "Kemeja flanel", harga: 120000, modal: 98000, lama: 11150, baru: 2750 },
  { nama: "Topi kanvas", harga: 45000, modal: 30000, lama: 10150, baru: 7000 },
];

describe("hitungUntung", () => {
  it.each(produkSpec)("$nama sesuai tabel spec", (p) => {
    expect(hitungUntung(p, lama).untung).toBe(p.lama);
    expect(hitungUntung(p, baru).untung).toBe(p.baru);
  });

  it("15% dari 95.000 tepat 14.250", () => {
    const h = hitungUntung({ harga: 95000, modal: 82000 }, baru);
    expect(h).toEqual({ potongan: 14250, biayaProses: 1250, sisa: 13000, untung: -2500 });
  });

  it("batasMaksimal membatasi potongan", () => {
    const h = hitungUntung({ harga: 95000, modal: 82000 }, { ...baru, batasMaksimal: 10000 });
    expect(h.potongan).toBe(10000);
    expect(h.untung).toBe(1750);
  });

  it("batasMaksimal di atas potongan tidak berpengaruh", () => {
    expect(hitungUntung({ harga: 95000, modal: 82000 }, { ...baru, batasMaksimal: 20000 }).potongan).toBe(14250);
  });

  it("isiPaket mengalikan modal", () => {
    const h = hitungUntung({ harga: 36000, modal: 9500, isiPaket: 3 }, baru);
    expect(h.sisa).toBe(7500);
    expect(h.untung).toBe(850);
  });

  it("persen pecahan dibulatkan ke rupiah terdekat", () => {
    expect(hitungUntung({ harga: 10001, modal: 0 }, { persen: 2.5, biayaTetap: 0, batasMaksimal: null }).potongan).toBe(250);
  });

  it("slider landing: kaos 18% rugi 1.150", () => {
    expect(hitungUntung({ harga: 30000, modal: 24500 }, { ...baru, persen: 18 }).untung).toBe(-1150);
  });
});

describe("titikImpas", () => {
  it("kaos polos katun dengan tarif 15%", () => {
    const kaos = { harga: 30000, modal: 24500 };
    const h = titikImpas(kaos, baru);
    expect(hitungUntung({ ...kaos, harga: h }, baru).untung).toBeGreaterThanOrEqual(0);
    expect(hitungUntung({ ...kaos, harga: h - 1 }, baru).untung).toBeLessThan(0);
    expect(h).toBe(30294);
  });

  it("dengan batasMaksimal", () => {
    const p = { harga: 0, modal: 82000 };
    const t = { ...baru, batasMaksimal: 5000 };
    const h = titikImpas(p, t);
    expect(hitungUntung({ ...p, harga: h }, t).untung).toBeGreaterThanOrEqual(0);
    expect(hitungUntung({ ...p, harga: h - 1 }, t).untung).toBeLessThan(0);
  });
});

describe("tarifDari", () => {
  const t: TarifBiaya = {
    id: 1,
    pengumumanId: 1,
    kategori: "Fashion",
    persenLama: 8,
    persenBaru: 15,
    biayaTetap: 1250,
    batasMaksimal: null,
  };

  it("memilih persen lama atau baru", () => {
    expect(tarifDari(t, "lama")).toEqual(lama);
    expect(tarifDari(t, "baru")).toEqual(baru);
  });

  it("null kalau data belum lengkap", () => {
    expect(tarifDari({ ...t, persenLama: null }, "lama")).toBeNull();
    expect(tarifDari({ ...t, persenLama: null }, "baru")).toEqual(baru);
    expect(tarifDari({ ...t, biayaTetap: null }, "baru")).toBeNull();
  });
});
