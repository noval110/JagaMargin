import { beforeEach, describe, expect, it } from "vitest";
import { cocokSandi } from "@/server/sandi";
import { UsulanBasi } from "../contract";
import { buatRepoMemory, resetDb } from ".";
import { TERJUAL_CONTOH } from "./seed";

const repo = buatRepoMemory();
const WAKTU = "2026-12-26T05:00:00.000Z";

beforeEach(() => resetDb());

async function usulanToko1() {
  const daftar = await repo.usulan.listByToko(1);
  const produk = await repo.produk.listByToko(1);
  const cari = (nama: string) => {
    const p = produk.find((x) => x.nama === nama)!;
    return daftar.find((u) => u.produkId === p.id)!;
  };
  return { chino: cari("Celana chino"), kausKaki: cari("Kaus kaki"), kaos: cari("Kaos polos katun") };
}

describe("seed", () => {
  it("toko 1 punya 20 produk dan total terjual sesuai", async () => {
    const produk = await repo.produk.listByToko(1);
    expect(produk).toHaveLength(20);
    expect(produk.map((p) => p.id)).toEqual([...produk.map((p) => p.id)].sort((a, b) => a - b));
    const total = await repo.penjualan.totalPerProduk(1);
    for (const p of produk) expect(total[p.id]).toBe(TERJUAL_CONTOH[p.nama]);
    const chino = produk.find((p) => p.nama === "Celana chino")!;
    expect(total[chino.id]).toBe(41);
    expect(chino).toMatchObject({ harga: 95000, modal: 82000, gambar: "celana", isiPaket: 1, aktif: true });
  });

  it("akun demo bisa dicari tanpa peduli huruf besar dan sandinya demo12345", async () => {
    const akun = await repo.akun.cariByEmail("Demo@JagaMargin.id");
    expect(akun).toMatchObject({ tokoId: 1, namaTampil: "Pemilik toko" });
    expect(cocokSandi("demo12345", akun!.passwordHash)).toBe(true);
    expect((await repo.toko.get(1))?.nama).toBe("Toko Contoh");
  });

  it("pengumuman Marketplace A di atas Marketplace B, lengkap dengan tarif, langkah, usulan", async () => {
    const daftar = await repo.pengumuman.listByToko(1);
    expect(daftar.map((p) => p.marketplace)).toEqual(["Marketplace A", "Marketplace B"]);
    const [a, b] = daftar;
    expect(a).toMatchObject({ id: 1, tglDiumumkan: "2026-10-01", tglBerlaku: "2027-01-01", status: "dihitung" });
    const teksSorotan = a.sorotan.map((s) => a.isi.slice(s.mulai, s.selesai));
    expect(teksSorotan).toEqual([
      "Marketplace A",
      "1 Oktober 2026",
      "1 Januari 2027",
      "Fashion",
      "8%",
      "15%",
      "Rp1.250",
    ]);
    expect(await repo.tarif.listByPengumuman(a.id)).toMatchObject([
      { kategori: "Fashion", persenLama: 8, persenBaru: 15, biayaTetap: 1250, batasMaksimal: null },
    ]);
    const analisis = (await repo.analisis.terbaruByPengumuman(a.id))!;
    expect(analisis.status).toBe("selesai");
    const langkah = await repo.langkah.listByAnalisis(analisis.id);
    expect(langkah.map((l) => l.ringkasan)).toEqual([
      "Fashion 8% ke 15%",
      "92 hari, memenuhi tiga bulan",
      "5 dari 20 produk",
      "3 rugi, 2 masih untung",
      "4 pilihan dibandingkan",
      "3 usulan siap",
    ]);
    expect(langkah.every((l) => l.status === "selesai")).toBe(true);
    const usulan = await repo.usulan.listByAnalisis(analisis.id);
    expect(usulan.map((u) => [u.judul, u.hargaLama, u.hargaBaru, u.isiPaketBaru, u.status])).toEqual([
      ["Naikkan harga celana chino", 95000, 102000, 1, "menunggu"],
      ["Jual kaus kaki dalam paket isi 3", 12000, 36000, 3, "menunggu"],
      ["Naikkan harga kaos polos katun", 30000, 33000, 1, "menunggu"],
    ]);

    const analisisB = (await repo.analisis.terbaruByPengumuman(b.id))!;
    expect((await repo.langkah.listByAnalisis(analisisB.id)).map((l) => l.ringkasan)[3]).toBe("0 rugi, 5 masih untung");
    expect(await repo.usulan.listByAnalisis(analisisB.id)).toEqual([]);
  });
});

describe("salinan", () => {
  it("mengubah objek hasil tidak mengubah state", async () => {
    const p = (await repo.produk.get(1))!;
    p.harga = 1;
    expect((await repo.produk.get(1))!.harga).toBe(95000);
  });
});

describe("analisis.tambah", () => {
  it("membuat analisis berjalan dan 6 langkah menunggu", async () => {
    const a = await repo.analisis.tambah(1, 1);
    expect(a.status).toBe("berjalan");
    const langkah = await repo.langkah.listByAnalisis(a.id);
    expect(langkah.map((l) => [l.urutan, l.fungsi, l.status])).toEqual([
      [1, "simpan_tarif", "menunggu"],
      [2, "cek_jeda_pemberitahuan", "menunggu"],
      [3, "ambil_produk_terdampak", "menunggu"],
      [4, "hitung_dampak", "menunggu"],
      [5, "bandingkan_opsi", "menunggu"],
      [6, "buat_usulan", "menunggu"],
    ]);
    expect((await repo.analisis.terbaruByPengumuman(1))!.id).toBe(a.id);
    await expect(repo.analisis.tambah(2, 1)).rejects.toThrow();
  });
});

describe("keputusan", () => {
  it("setujui mengubah harga, menulis persetujuan dan riwayat, dan status usulan", async () => {
    const { chino } = await usulanToko1();
    const hasil = await repo.keputusan.setujui({ usulanId: chino.id, hargaFinal: 101000, oleh: "Pemilik toko", waktu: WAKTU });
    expect(hasil.produk.harga).toBe(101000);
    expect(hasil.persetujuan).toMatchObject({ keputusan: "setuju", hargaFinal: 101000, oleh: "Pemilik toko" });
    expect(hasil.riwayat).toMatchObject({ hargaLama: 95000, hargaBaru: 101000, isiPaketLama: 1, isiPaketBaru: 1 });
    expect((await repo.produk.get(chino.produkId))!.harga).toBe(101000);
    // hargaBaru tetap angka usulan; harga final ada di persetujuan.
    expect(await repo.usulan.get(chino.id)).toMatchObject({ status: "disetujui", hargaBaru: 102000 });
    const riwayat = await repo.riwayat.listByToko(1);
    expect(riwayat).toHaveLength(1);
    expect(riwayat[0].usulan.id).toBe(chino.id);
    expect(riwayat[0].persetujuan.id).toBe(hasil.persetujuan.id);
  });

  it("setujui paket mengubah isi paket", async () => {
    const { kausKaki } = await usulanToko1();
    const hasil = await repo.keputusan.setujui({ usulanId: kausKaki.id, hargaFinal: 36000, oleh: "Pemilik toko", waktu: WAKTU });
    expect(hasil.produk).toMatchObject({ harga: 36000, isiPaket: 3, aktif: true });
  });

  it("setujui usulan yang bukan menunggu gagal tanpa perubahan", async () => {
    const { chino } = await usulanToko1();
    await repo.keputusan.setujui({ usulanId: chino.id, hargaFinal: 102000, oleh: "Pemilik toko", waktu: WAKTU });
    const sebelum = {
      produk: await repo.produk.listByToko(1),
      usulan: await repo.usulan.listByToko(1),
      riwayat: await repo.riwayat.listByToko(1),
    };
    await expect(
      repo.keputusan.setujui({ usulanId: chino.id, hargaFinal: 99000, oleh: "Pemilik toko", waktu: WAKTU }),
    ).rejects.toThrow();
    await expect(repo.keputusan.tolak({ usulanId: chino.id, oleh: "Pemilik toko", waktu: WAKTU })).rejects.toThrow();
    expect({
      produk: await repo.produk.listByToko(1),
      usulan: await repo.usulan.listByToko(1),
      riwayat: await repo.riwayat.listByToko(1),
    }).toEqual(sebelum);
  });

  it("setujui usulan basi melempar UsulanBasi tanpa perubahan", async () => {
    const { chino, kausKaki } = await usulanToko1();
    const basi = await repo.usulan.tambah({ ...chino, hargaLama: 90000 });
    const sebelum = { produk: await repo.produk.listByToko(1), riwayat: await repo.riwayat.listByToko(1) };
    await expect(
      repo.keputusan.setujui({ usulanId: basi.id, hargaFinal: 101000, oleh: "Pemilik toko", waktu: WAKTU }),
    ).rejects.toBeInstanceOf(UsulanBasi);
    const isiBeda = await repo.usulan.tambah({ ...kausKaki, isiPaketLama: 3 });
    await expect(
      repo.keputusan.setujui({ usulanId: isiBeda.id, hargaFinal: 36000, oleh: "Pemilik toko", waktu: WAKTU }),
    ).rejects.toBeInstanceOf(UsulanBasi);
    expect({ produk: await repo.produk.listByToko(1), riwayat: await repo.riwayat.listByToko(1) }).toEqual(sebelum);
    expect((await repo.usulan.get(basi.id))!.status).toBe("menunggu");
  });

  it("paling banyak satu usulan kembalikan menunggu per produk", async () => {
    const { chino } = await usulanToko1();
    const data = {
      analisisId: null,
      produkId: chino.produkId,
      jenisOpsi: "kembalikan" as const,
      judul: "Kembalikan harga celana chino",
      alasan: "Diajukan dari riwayat harga.",
      hargaLama: 95000,
      hargaBaru: 90000,
      isiPaketLama: 1,
      isiPaketBaru: 1,
    };
    const pertama = await repo.usulan.tambah(data);
    await expect(repo.usulan.tambah(data)).rejects.toThrow(/kembalikan/);
    await repo.keputusan.tolak({ usulanId: pertama.id, oleh: "Pemilik toko", waktu: WAKTU });
    const kedua = await repo.usulan.tambah(data);
    // Membatalkan penolakan yang pertama akan membuat dua usulan kembalikan menunggu.
    await expect(repo.keputusan.batalkan({ usulanId: pertama.id, oleh: "Pemilik toko", waktu: WAKTU })).rejects.toThrow();
    expect((await repo.usulan.get(pertama.id))!.status).toBe("ditolak");
    expect((await repo.usulan.get(kedua.id))!.status).toBe("menunggu");
  });

  it("tolak tidak mengubah harga", async () => {
    const { kaos } = await usulanToko1();
    const p = await repo.keputusan.tolak({ usulanId: kaos.id, oleh: "Pemilik toko", waktu: WAKTU });
    expect(p.keputusan).toBe("tolak");
    expect((await repo.produk.get(kaos.produkId))!.harga).toBe(30000);
    expect((await repo.usulan.get(kaos.id))!.status).toBe("ditolak");
    expect(await repo.riwayat.listByToko(1)).toEqual([]);

    const u = await repo.keputusan.batalkan({ usulanId: kaos.id, oleh: "Pemilik toko", waktu: WAKTU });
    expect(u.status).toBe("menunggu");
  });

  it("batalkan usulan disetujui membalik harga dan isi paket serta mencatat pembalikan", async () => {
    const { kausKaki } = await usulanToko1();
    await repo.keputusan.setujui({ usulanId: kausKaki.id, hargaFinal: 36000, oleh: "Pemilik toko", waktu: WAKTU });
    const u = await repo.keputusan.batalkan({ usulanId: kausKaki.id, oleh: "Pemilik toko", waktu: "2026-12-26T06:00:00.000Z" });
    expect(u.status).toBe("menunggu");
    expect(await repo.produk.get(kausKaki.produkId)).toMatchObject({ harga: 12000, isiPaket: 1, aktif: true });
    const riwayat = await repo.riwayat.listByToko(1);
    expect(riwayat).toHaveLength(2);
    expect(riwayat[0]).toMatchObject({ hargaLama: 36000, hargaBaru: 12000, isiPaketLama: 3, isiPaketBaru: 1 });
    expect(riwayat[0].persetujuan).toMatchObject({ keputusan: "tolak", hargaFinal: 12000, oleh: "Pemilik toko" });

    // Sesudah dibatalkan, usulan bisa disetujui lagi.
    await repo.keputusan.setujui({ usulanId: kausKaki.id, hargaFinal: 35000, oleh: "Pemilik toko", waktu: WAKTU });
    expect((await repo.produk.get(kausKaki.produkId))!.harga).toBe(35000);
  });

  it("batalkan gagal tanpa perubahan kalau harga produk sudah berubah lagi", async () => {
    const { chino } = await usulanToko1();
    await repo.keputusan.setujui({ usulanId: chino.id, hargaFinal: 102000, oleh: "Pemilik toko", waktu: WAKTU });
    const kembali = await repo.usulan.tambah({
      analisisId: null,
      produkId: chino.produkId,
      jenisOpsi: "kembalikan",
      judul: "Kembalikan harga celana chino",
      alasan: "Diajukan dari riwayat harga.",
      hargaLama: 102000,
      hargaBaru: 95000,
      isiPaketLama: 1,
      isiPaketBaru: 1,
    });
    await repo.keputusan.setujui({ usulanId: kembali.id, hargaFinal: 95000, oleh: "Pemilik toko", waktu: WAKTU });
    const sebelum = await repo.riwayat.listByToko(1);
    await expect(repo.keputusan.batalkan({ usulanId: chino.id, oleh: "Pemilik toko", waktu: WAKTU })).rejects.toThrow();
    expect(await repo.riwayat.listByToko(1)).toEqual(sebelum);
    expect((await repo.usulan.get(chino.id))!.status).toBe("disetujui");
    expect((await repo.produk.get(chino.produkId))!.harga).toBe(95000);
  });

  it("berhenti jual menonaktifkan produk dan batalkan mengaktifkannya lagi", async () => {
    const u = await repo.usulan.tambah({
      analisisId: 1,
      produkId: 4,
      jenisOpsi: "berhenti_jual",
      judul: "Berhenti jual kemeja flanel",
      alasan: "x",
      hargaLama: 120000,
      hargaBaru: 120000,
      isiPaketLama: 1,
      isiPaketBaru: 1,
    });
    await repo.keputusan.setujui({ usulanId: u.id, hargaFinal: 120000, oleh: "Pemilik toko", waktu: WAKTU });
    expect((await repo.produk.get(4))!.aktif).toBe(false);
    await repo.keputusan.batalkan({ usulanId: u.id, oleh: "Pemilik toko", waktu: WAKTU });
    expect((await repo.produk.get(4))!.aktif).toBe(true);
  });
});

describe("demo.buatTokoDemo", () => {
  it("menyalin data contoh dengan id baru tanpa mengubah toko 1", async () => {
    const sebelum = {
      produk: await repo.produk.listByToko(1),
      pengumuman: await repo.pengumuman.listByToko(1),
      usulan: await repo.usulan.listByToko(1),
    };
    const { akun, toko } = await repo.demo.buatTokoDemo();
    expect(toko).toMatchObject({ id: 2, nama: "Toko Contoh", email: "demo-2@jagamargin.local" });
    expect(akun).toMatchObject({ tokoId: 2, email: "demo-2@jagamargin.local", namaTampil: "Pemilik toko" });
    expect(await repo.akun.cariByEmail("demo-2@jagamargin.local")).toMatchObject({ id: akun.id });

    const produk = await repo.produk.listByToko(2);
    expect(produk).toHaveLength(20);
    const idProdukLama = new Set(sebelum.produk.map((p) => p.id));
    expect(produk.some((p) => idProdukLama.has(p.id))).toBe(false);
    const total = await repo.penjualan.totalPerProduk(2);
    expect(total[produk.find((p) => p.nama === "Kaus kaki")!.id]).toBe(126);

    const pengumuman = await repo.pengumuman.listByToko(2);
    expect(pengumuman).toHaveLength(2);
    expect(pengumuman.every((p) => p.tokoId === 2 && !sebelum.pengumuman.some((q) => q.id === p.id))).toBe(true);
    const analisis = (await repo.analisis.terbaruByPengumuman(pengumuman[0].id))!;
    expect(analisis.tokoId).toBe(2);
    expect(await repo.langkah.listByAnalisis(analisis.id)).toHaveLength(6);
    expect((await repo.tarif.listByPengumuman(pengumuman[0].id))[0].kategori).toBe("Fashion");

    const usulan = await repo.usulan.listByToko(2);
    expect(usulan).toHaveLength(3);
    const idProdukBaru = new Set(produk.map((p) => p.id));
    expect(usulan.every((u) => idProdukBaru.has(u.produkId) && u.analisisId === analisis.id)).toBe(true);

    expect({
      produk: await repo.produk.listByToko(1),
      pengumuman: await repo.pengumuman.listByToko(1),
      usulan: await repo.usulan.listByToko(1),
    }).toEqual(sebelum);

    const kedua = await repo.demo.buatTokoDemo();
    expect(kedua.akun.email).toBe("demo-3@jagamargin.local");
  });
});

describe("lain-lain", () => {
  it("hapusMenungguByAnalisis hanya menghapus usulan menunggu", async () => {
    const { chino } = await usulanToko1();
    await repo.keputusan.setujui({ usulanId: chino.id, hargaFinal: 102000, oleh: "Pemilik toko", waktu: WAKTU });
    await repo.usulan.hapusMenungguByAnalisis(chino.analisisId!);
    const sisa = await repo.usulan.listByAnalisis(chino.analisisId!);
    expect(sisa.map((u) => u.id)).toEqual([chino.id]);
  });

  it("tarif.simpan mengganti semua tarif pengumuman", async () => {
    const baru = await repo.tarif.simpan(1, [
      { kategori: "Fashion", persenLama: 8, persenBaru: 12, biayaTetap: 1000, batasMaksimal: 20000 },
    ]);
    expect(await repo.tarif.listByPengumuman(1)).toEqual(baru);
  });

  it("pengumuman.tambah menyimpan sorotan dan status dibaca", async () => {
    const p = await repo.pengumuman.tambah({
      tokoId: 1,
      marketplace: "Marketplace C",
      isi: "teks",
      tglDiumumkan: null,
      tglBerlaku: null,
      sorotan: [{ mulai: 0, selesai: 4, kolom: "marketplace" }],
    });
    expect(p.status).toBe("dibaca");
    expect((await repo.pengumuman.get(p.id))!.sorotan).toEqual([{ mulai: 0, selesai: 4, kolom: "marketplace" }]);
    expect((await repo.pengumuman.listByToko(1))[0].id).toBe(p.id);
  });
});
