import { beforeEach, describe, expect, it } from "vitest";
import { getRepo } from "@/server/repo";
import { resetDb } from "@/server/repo/memory";
import { buatAlatAgen } from "./alat";

beforeEach(() => resetDb());

/** Analisis baru atas pengumuman seed 1 (Fashion 8% ke 15%) milik toko 1. */
async function siapkan() {
  const repo = getRepo();
  const analisis = await repo.analisis.tambah(1, 1);
  const alat = buatAlatAgen({ repo, tokoId: 1, analisisId: analisis.id, pengumumanId: 1 });
  return { repo, alat, analisisId: analisis.id };
}

const pilihan = (produkId: number) => ({
  produkId,
  jenisOpsi: "naik_harga" as const,
  hargaBaru: 102000,
  isiPaketBaru: 1,
  judul: "Naikkan harga",
  alasan: "Alasan.",
});

describe("alat agen", () => {
  it("menolak alat yang dipanggil di luar urutan", async () => {
    const { repo, alat, analisisId } = await siapkan();
    await expect(alat.hitung_dampak()).rejects.toThrow(/sebelum simpan_tarif/);
    await alat.simpan_tarif();
    await expect(alat.simpan_tarif()).rejects.toThrow(/sudah selesai/);
    await expect(alat.ambil_produk_terdampak()).rejects.toThrow(/sebelum cek_jeda_pemberitahuan/);
    const langkah = await repo.langkah.listByAnalisis(analisisId);
    expect(langkah.map((l) => l.status)).toEqual(["selesai", "menunggu", "menunggu", "menunggu", "menunggu", "menunggu"]);
  });

  it("mencatat ringkasan tiap langkah dan tidak mengubah harga", async () => {
    const { repo, alat, analisisId } = await siapkan();
    const hargaAwal = (await repo.produk.listByToko(1)).map((p) => p.harga);

    expect((await alat.simpan_tarif()).tarif.kategori).toBe("Fashion");
    expect(await alat.cek_jeda_pemberitahuan()).toMatchObject({ hari: 92, memenuhiTigaBulan: true });
    const ambil = await alat.ambil_produk_terdampak();
    expect(ambil.terdampak.map((p) => p.nama)).toEqual([
      "Celana chino",
      "Kaus kaki",
      "Kaos polos katun",
      "Kemeja flanel",
      "Topi kanvas",
    ]);
    const dampak = await alat.hitung_dampak();
    expect(dampak.jumlahRugi).toBe(3);
    const rugi = dampak.dampak.filter((d) => d.rugi).map((d) => d.produkId);
    const banding = await alat.bandingkan_opsi({ produkIds: rugi });
    expect(banding.perProduk[0].opsi).toHaveLength(4);
    const hasil = await alat.buat_usulan({ usulan: [pilihan(rugi[0])] });
    expect(hasil.usulan).toHaveLength(1);
    expect(hasil.usulan[0]).toMatchObject({ analisisId, hargaLama: 95000, hargaBaru: 102000, status: "menunggu" });

    const langkah = await repo.langkah.listByAnalisis(analisisId);
    expect(langkah.map((l) => l.ringkasan)).toEqual([
      "Fashion 8% ke 15%",
      "92 hari, memenuhi tiga bulan",
      "5 dari 20 produk",
      "3 rugi, 2 masih untung",
      "4 pilihan dibandingkan",
      "1 usulan siap",
    ]);
    expect((await repo.produk.listByToko(1)).map((p) => p.harga)).toEqual(hargaAwal);
  });

  it("tanpa produk rugi: bandingkan kosong dan tidak ada usulan", async () => {
    const { repo, alat, analisisId } = await siapkan();
    await alat.simpan_tarif();
    await alat.cek_jeda_pemberitahuan();
    await alat.ambil_produk_terdampak();
    await alat.hitung_dampak();
    await alat.bandingkan_opsi({ produkIds: [] });
    await alat.buat_usulan({ usulan: [] });
    const langkah = await repo.langkah.listByAnalisis(analisisId);
    expect(langkah[4].ringkasan).toBe("Tidak ada yang perlu dibandingkan");
    expect(langkah[5].ringkasan).toBe("Tidak ada usulan");
  });

  it("menolak produk bukan milik toko atau tidak terdampak, opsi kembalikan, dan produk ganda", async () => {
    const { repo, alat, analisisId } = await siapkan();
    const demo = await repo.demo.buatTokoDemo();
    const produkLain = (await repo.produk.listByToko(demo.toko.id))[0];
    const produkToko1 = await repo.produk.listByToko(1);
    const chino = produkToko1.find((p) => p.nama === "Celana chino")!;
    const botol = produkToko1.find((p) => p.nama === "Botol minum 600 ml")!;

    await alat.simpan_tarif();
    await alat.cek_jeda_pemberitahuan();
    await alat.ambil_produk_terdampak();
    await alat.hitung_dampak();
    await expect(alat.bandingkan_opsi({ produkIds: [produkLain.id] })).rejects.toThrow(/tidak termasuk/);
    await expect(alat.bandingkan_opsi({ produkIds: [botol.id] })).rejects.toThrow(/tidak termasuk/);
    await alat.bandingkan_opsi({ produkIds: [chino.id] });

    await expect(alat.buat_usulan({ usulan: [pilihan(produkLain.id)] })).rejects.toThrow(/tidak termasuk/);
    await expect(alat.buat_usulan({ usulan: [pilihan(botol.id)] })).rejects.toThrow(/tidak termasuk/);
    await expect(
      alat.buat_usulan({ usulan: [{ ...pilihan(chino.id), jenisOpsi: "kembalikan" as never }] }),
    ).rejects.toThrow();
    await expect(alat.buat_usulan({ usulan: [pilihan(chino.id), pilihan(chino.id)] })).rejects.toThrow(/lebih dari sekali/);
    await expect(alat.buat_usulan({ usulan: [{ ...pilihan(chino.id), hargaBaru: 0 }] })).rejects.toThrow();
    await expect(alat.buat_usulan({ usulan: [{ ...pilihan(chino.id), isiPaketBaru: 101 }] })).rejects.toThrow();
    await expect(alat.buat_usulan({ usulan: [{ ...pilihan(chino.id), judul: "x".repeat(121) }] })).rejects.toThrow();
    expect(await repo.usulan.listByAnalisis(analisisId)).toHaveLength(0);
  });

  it("buat_usulan menolak pilihan yang tidak cocok dengan opsi hasil domain", async () => {
    const { repo, alat, analisisId } = await siapkan();
    const produk = await repo.produk.listByToko(1);
    const chino = produk.find((p) => p.nama === "Celana chino")!;
    await alat.simpan_tarif();
    await alat.cek_jeda_pemberitahuan();
    await alat.ambil_produk_terdampak();
    await alat.hitung_dampak();
    await alat.bandingkan_opsi({ produkIds: [chino.id] });

    const dasar = pilihan(chino.id);
    const salah = [
      { ...dasar, hargaBaru: 101000 }, // di bawah opsi naik_harga Rp102.000
      { ...dasar, isiPaketBaru: 2 },
      { ...dasar, jenisOpsi: "paket" as const, hargaBaru: 285000, isiPaketBaru: 2 },
      { ...dasar, jenisOpsi: "paket" as const, hargaBaru: 200000, isiPaketBaru: 3 },
      { ...dasar, jenisOpsi: "kurangi_promo" as const, hargaBaru: 95000 },
      { ...dasar, jenisOpsi: "berhenti_jual" as const, hargaBaru: 1 },
    ];
    for (const u of salah) {
      await expect(alat.buat_usulan({ usulan: [u] }), JSON.stringify(u)).rejects.toThrow();
    }
    expect(await repo.usulan.listByAnalisis(analisisId)).toHaveLength(0);
  });

  it("buat_usulan menerima naik harga yang dibulatkan ke atas dan berhenti jual dengan harga sekarang", async () => {
    const { repo, alat } = await siapkan();
    const produk = await repo.produk.listByToko(1);
    const chino = produk.find((p) => p.nama === "Celana chino")!;
    const kaos = produk.find((p) => p.nama === "Kaos polos katun")!;
    await alat.simpan_tarif();
    await alat.cek_jeda_pemberitahuan();
    await alat.ambil_produk_terdampak();
    await alat.hitung_dampak();
    await alat.bandingkan_opsi({ produkIds: [chino.id, kaos.id] });
    const hasil = await alat.buat_usulan({
      usulan: [
        { ...pilihan(chino.id), hargaBaru: 103000 },
        { ...pilihan(kaos.id), jenisOpsi: "berhenti_jual", hargaBaru: kaos.harga, isiPaketBaru: 1 },
      ],
    });
    expect(hasil.usulan.map((u) => [u.jenisOpsi, u.hargaBaru])).toEqual([
      ["naik_harga", 103000],
      ["berhenti_jual", kaos.harga],
    ]);
  });

  it("menolak analisis yang tidak cocok dengan toko", async () => {
    const repo = getRepo();
    const analisis = await repo.analisis.tambah(1, 1);
    const alat = buatAlatAgen({ repo, tokoId: 2, analisisId: analisis.id, pengumumanId: 1 });
    await expect(alat.simpan_tarif()).rejects.toThrow(/tidak cocok/);
  });
});
