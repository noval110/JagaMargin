import { describe, expect, it } from "vitest";
import { opsiHarga, opsiTerbaik } from "./opsi";
import type { TarifHitung } from "./types";

const lama: TarifHitung = { persen: 8, biayaTetap: 1250, batasMaksimal: null };
const baru: TarifHitung = { persen: 15, biayaTetap: 1250, batasMaksimal: null };

const chino = { nama: "Celana chino", harga: 95000, modal: 82000 };
const kausKaki = { nama: "Kaus kaki", harga: 12000, modal: 9500 };
const kaos = { nama: "Kaos polos katun", harga: 30000, modal: 24500 };

describe("opsiHarga", () => {
  it("selalu 4 opsi berurutan", () => {
    expect(opsiHarga(chino, lama, baru).map((o) => o.jenisOpsi)).toEqual([
      "naik_harga",
      "paket",
      "kurangi_promo",
      "berhenti_jual",
    ]);
  });

  it.each([
    [chino, 102000, 3450, 285000, -5000],
    [kausKaki, 13000, 300, 36000, 850],
    [kaos, 33000, 2300, 90000, 1750],
  ])("$nama: naik harga dan paket", (p, hargaNaik, untungNaik, hargaPaket, untungPaket) => {
    const [naik, paket] = opsiHarga(p, lama, baru);
    expect(naik).toMatchObject({ tersedia: true, hargaBaru: hargaNaik, isiPaketBaru: 1, untungBaru: untungNaik });
    expect(paket).toMatchObject({ tersedia: true, hargaBaru: hargaPaket, isiPaketBaru: 3, untungBaru: untungPaket });
  });

  it("catatan naik harga", () => {
    expect(opsiHarga(chino, lama, baru)[0].catatan).toBe("Naik Rp7.000 ke Rp102.000");
  });

  it("kurangi promo dan berhenti jual", () => {
    const [, , promo, berhenti] = opsiHarga(chino, lama, baru);
    expect(promo).toEqual({
      jenisOpsi: "kurangi_promo",
      tersedia: false,
      hargaBaru: 95000,
      isiPaketBaru: 1,
      untungBaru: -2500,
      catatan: "Data promo belum tersedia, jadi pilihan ini belum bisa dihitung.",
    });
    expect(berhenti).toEqual({
      jenisOpsi: "berhenti_jual",
      tersedia: true,
      hargaBaru: 95000,
      isiPaketBaru: 1,
      untungBaru: 0,
      catatan: "Produk tidak dijual lagi, jadi tidak ada untung maupun rugi.",
    });
  });

  it("produk yang sudah paket tidak bisa dipaket lagi", () => {
    const [naik, paket] = opsiHarga({ nama: "Kaus kaki isi 3", harga: 36000, modal: 9500, isiPaket: 3 }, lama, baru);
    expect(paket).toMatchObject({ tersedia: false, isiPaketBaru: 3, catatan: "Sudah dijual dalam paket." });
    expect(naik.isiPaketBaru).toBe(3);
  });

  it("untung lama <= 0: naik harga cukup sampai tidak rugi", () => {
    const p = { nama: "Rugi", harga: 10000, modal: 10000 };
    const [naik] = opsiHarga(p, lama, baru);
    expect(naik.untungBaru).toBeGreaterThanOrEqual(0);
    expect(naik.hargaBaru % 1000).toBe(0);
    expect(naik.hargaBaru).toBe(14000);
  });
});

describe("opsiTerbaik", () => {
  it.each([
    [chino, "naik_harga"],
    [kausKaki, "paket"],
    [kaos, "naik_harga"],
  ])("%o -> %s", (p, jenis) => {
    expect(opsiTerbaik(opsiHarga(p, lama, baru)).jenisOpsi).toBe(jenis);
  });

  it("seri: ambil yang pertama, abaikan yang tidak tersedia", () => {
    const dasar = { hargaBaru: 1, isiPaketBaru: 1, catatan: "" };
    expect(
      opsiTerbaik([
        { ...dasar, jenisOpsi: "kurangi_promo", tersedia: false, untungBaru: 999 },
        { ...dasar, jenisOpsi: "paket", tersedia: true, untungBaru: 5 },
        { ...dasar, jenisOpsi: "naik_harga", tersedia: true, untungBaru: 5 },
      ]).jenisOpsi,
    ).toBe("paket");
  });
});
