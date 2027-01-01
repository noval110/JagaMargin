// Implementasi in-memory kontrak Repo. Data hilang saat server restart.
// Semua method mengembalikan salinan supaya state hanya berubah lewat repo.
// Tiap method mutasi memvalidasi semua dulu tanpa await di tengah, baru mengubah,
// sehingga gagal berarti tidak ada yang berubah.

import { randomBytes } from "node:crypto";
import { NAMA_FUNGSI, type Persetujuan, type RiwayatHarga, type UsulanHarga } from "@/domain/types";
import { hashSandi } from "@/server/sandi";
import { UsulanBasi, type Repo } from "../contract";
import { idBaru, nonceSesiBaru, type Db } from "./db";
import { buatDbAwal, isiDataContoh } from "./seed";

declare global {
  var __jagamarginDb: Db | undefined;
}

function db(): Db {
  globalThis.__jagamarginDb ??= buatDbAwal();
  return globalThis.__jagamarginDb;
}

/** Untuk test: kembali ke data seed. */
export function resetDb(): void {
  globalThis.__jagamarginDb = buatDbAwal();
}

const salin = <T>(x: T): T => structuredClone(x);
const sekarang = () => new Date().toISOString();

function wajib<T>(x: T | undefined, pesan: string): T {
  if (x === undefined) throw new Error(pesan);
  return x;
}

/** Urut dari yang terbaru: waktu turun, lalu id turun. */
function terbaruDulu<T extends { id: number }>(waktu: (x: T) => string) {
  return (a: T, b: T) => (waktu(a) === waktu(b) ? b.id - a.id : waktu(a) < waktu(b) ? 1 : -1);
}

function cariUsulan(d: Db, id: number): UsulanHarga {
  return wajib(
    d.usulan.find((u) => u.id === id),
    `Usulan ${id} tidak ditemukan`,
  );
}

function adaKembalikanMenunggu(d: Db, produkId: number): boolean {
  return d.usulan.some((u) => u.produkId === produkId && u.jenisOpsi === "kembalikan" && u.status === "menunggu");
}

export function buatRepoMemory(): Repo {
  return {
    akun: {
      async cariByEmail(email) {
        const e = email.trim().toLowerCase();
        return salin(db().akun.find((a) => a.email.toLowerCase() === e) ?? null);
      },
      async get(id) {
        return salin(db().akun.find((a) => a.id === id) ?? null);
      },
    },

    toko: {
      async get(id) {
        return salin(db().toko.find((t) => t.id === id) ?? null);
      },
    },

    produk: {
      async listByToko(tokoId) {
        return salin(db().produk.filter((p) => p.tokoId === tokoId).sort((a, b) => a.id - b.id));
      },
      async get(id) {
        return salin(db().produk.find((p) => p.id === id) ?? null);
      },
      async tambah(data) {
        const d = db();
        wajib(
          d.toko.find((t) => t.id === data.tokoId),
          `Toko ${data.tokoId} tidak ditemukan`,
        );
        const produk = { ...salin(data), gambar: data.gambar ?? null, isiPaket: 1, aktif: true, id: idBaru(d, "produk") };
        d.produk.push(produk);
        return salin(produk);
      },
    },

    penjualan: {
      async totalPerProduk(tokoId) {
        const d = db();
        const milikToko = new Set(d.produk.filter((p) => p.tokoId === tokoId).map((p) => p.id));
        const total: Record<number, number> = {};
        for (const j of d.penjualan) {
          if (milikToko.has(j.produkId)) total[j.produkId] = (total[j.produkId] ?? 0) + j.jumlah;
        }
        return total;
      },
    },

    pengumuman: {
      async listByToko(tokoId) {
        return salin(
          db()
            .pengumuman.filter((p) => p.tokoId === tokoId)
            .sort(terbaruDulu((p) => p.dibuatPada)),
        );
      },
      async get(id) {
        return salin(db().pengumuman.find((p) => p.id === id) ?? null);
      },
      async tambah(data) {
        const d = db();
        wajib(
          d.toko.find((t) => t.id === data.tokoId),
          `Toko ${data.tokoId} tidak ditemukan`,
        );
        const p = { ...salin(data), id: idBaru(d, "pengumuman"), status: "dibaca" as const, dibuatPada: sekarang() };
        d.pengumuman.push(p);
        return salin(p);
      },
      async update(id, patch) {
        const p = wajib(
          db().pengumuman.find((x) => x.id === id),
          `Pengumuman ${id} tidak ditemukan`,
        );
        if (patch.marketplace !== undefined) p.marketplace = patch.marketplace;
        if (patch.tglDiumumkan !== undefined) p.tglDiumumkan = patch.tglDiumumkan;
        if (patch.tglBerlaku !== undefined) p.tglBerlaku = patch.tglBerlaku;
        if (patch.status !== undefined) p.status = patch.status;
        return salin(p);
      },
    },

    tarif: {
      async listByPengumuman(pengumumanId) {
        return salin(db().tarif.filter((t) => t.pengumumanId === pengumumanId).sort((a, b) => a.id - b.id));
      },
      async simpan(pengumumanId, daftar) {
        const d = db();
        wajib(
          d.pengumuman.find((p) => p.id === pengumumanId),
          `Pengumuman ${pengumumanId} tidak ditemukan`,
        );
        d.tarif = d.tarif.filter((t) => t.pengumumanId !== pengumumanId);
        const baru = daftar.map((t) => ({ ...salin(t), id: idBaru(d, "tarif"), pengumumanId }));
        d.tarif.push(...baru);
        return salin(baru);
      },
    },

    analisis: {
      async get(id) {
        return salin(db().analisis.find((a) => a.id === id) ?? null);
      },
      async terbaruByPengumuman(pengumumanId) {
        const daftar = db().analisis.filter((a) => a.pengumumanId === pengumumanId);
        return salin(daftar.reduce<(typeof daftar)[number] | null>((m, a) => (!m || a.id > m.id ? a : m), null));
      },
      async tambah(tokoId, pengumumanId) {
        const d = db();
        const p = wajib(
          d.pengumuman.find((x) => x.id === pengumumanId),
          `Pengumuman ${pengumumanId} tidak ditemukan`,
        );
        if (p.tokoId !== tokoId) throw new Error(`Pengumuman ${pengumumanId} bukan milik toko ${tokoId}`);
        const waktu = sekarang();
        const analisis = { id: idBaru(d, "analisis"), tokoId, pengumumanId, status: "berjalan" as const, dibuatPada: waktu };
        d.analisis.push(analisis);
        NAMA_FUNGSI.forEach((fungsi, i) => {
          d.langkah.push({
            id: idBaru(d, "langkah"),
            analisisId: analisis.id,
            urutan: i + 1,
            fungsi,
            status: "menunggu",
            ringkasan: null,
            hasil: null,
            waktu,
          });
        });
        return salin(analisis);
      },
      async updateStatus(id, status) {
        const a = wajib(
          db().analisis.find((x) => x.id === id),
          `Analisis ${id} tidak ditemukan`,
        );
        a.status = status;
        return salin(a);
      },
    },

    langkah: {
      async listByAnalisis(analisisId) {
        return salin(db().langkah.filter((l) => l.analisisId === analisisId).sort((a, b) => a.urutan - b.urutan));
      },
      async update(analisisId, fungsi, patch) {
        const l = wajib(
          db().langkah.find((x) => x.analisisId === analisisId && x.fungsi === fungsi),
          `Langkah ${fungsi} analisis ${analisisId} tidak ditemukan`,
        );
        l.status = patch.status;
        if (patch.ringkasan !== undefined) l.ringkasan = patch.ringkasan;
        if (patch.hasil !== undefined) l.hasil = salin(patch.hasil);
        l.waktu = sekarang();
        return salin(l);
      },
    },

    usulan: {
      async get(id) {
        return salin(db().usulan.find((u) => u.id === id) ?? null);
      },
      async listByAnalisis(analisisId) {
        return salin(db().usulan.filter((u) => u.analisisId === analisisId).sort((a, b) => a.id - b.id));
      },
      async listByToko(tokoId) {
        const d = db();
        const milikToko = new Set(d.produk.filter((p) => p.tokoId === tokoId).map((p) => p.id));
        return salin(d.usulan.filter((u) => milikToko.has(u.produkId)).sort(terbaruDulu((u) => u.dibuatPada)));
      },
      async tambah(data) {
        const d = db();
        wajib(
          d.produk.find((p) => p.id === data.produkId),
          `Produk ${data.produkId} tidak ditemukan`,
        );
        if (data.jenisOpsi === "kembalikan" && adaKembalikanMenunggu(d, data.produkId)) {
          throw new Error(`Produk ${data.produkId} sudah punya usulan kembalikan yang menunggu`);
        }
        if (data.analisisId !== null) {
          wajib(
            d.analisis.find((a) => a.id === data.analisisId),
            `Analisis ${data.analisisId} tidak ditemukan`,
          );
        }
        const u: UsulanHarga = { ...salin(data), id: idBaru(d, "usulan"), status: "menunggu", dibuatPada: sekarang() };
        d.usulan.push(u);
        return salin(u);
      },
      async hapusMenungguByAnalisis(analisisId) {
        const d = db();
        // Usulan yang pernah diputuskan lalu dibatalkan punya PERSETUJUAN dan RIWAYAT_HARGA;
        // menghapusnya akan memutus jejak riwayat, jadi dibiarkan.
        const punyaJejak = new Set(d.persetujuan.map((p) => p.usulanId));
        d.usulan = d.usulan.filter(
          (u) => !(u.analisisId === analisisId && u.status === "menunggu" && !punyaJejak.has(u.id)),
        );
      },
    },

    keputusan: {
      async setujui({ usulanId, hargaFinal, oleh, waktu }) {
        const d = db();
        const u = cariUsulan(d, usulanId);
        if (u.status !== "menunggu") throw new Error(`Usulan ${usulanId} sudah diputuskan`);
        if (!Number.isInteger(hargaFinal) || hargaFinal < 0) throw new Error("Harga final harus bilangan bulat rupiah");
        const p = wajib(
          d.produk.find((x) => x.id === u.produkId),
          `Produk ${u.produkId} tidak ditemukan`,
        );
        if (p.harga !== u.hargaLama || p.isiPaket !== u.isiPaketLama) {
          throw new UsulanBasi(usulanId);
        }

        const persetujuan: Persetujuan = {
          id: idBaru(d, "persetujuan"),
          usulanId,
          keputusan: "setuju",
          hargaFinal,
          oleh,
          waktu,
        };
        const riwayat: RiwayatHarga = {
          id: idBaru(d, "riwayat"),
          persetujuanId: persetujuan.id,
          produkId: p.id,
          hargaLama: p.harga,
          hargaBaru: hargaFinal,
          isiPaketLama: p.isiPaket,
          isiPaketBaru: u.isiPaketBaru,
          waktu,
        };
        d.aktifSebelum[riwayat.id] = p.aktif;
        u.status = "disetujui";
        p.harga = hargaFinal;
        p.isiPaket = u.isiPaketBaru;
        if (u.jenisOpsi === "berhenti_jual") p.aktif = false;
        // Mengembalikan harga lama juga menghidupkan lagi produk yang sempat berhenti dijual.
        if (u.jenisOpsi === "kembalikan") p.aktif = true;
        d.persetujuan.push(persetujuan);
        d.riwayat.push(riwayat);
        return salin({ persetujuan, riwayat, produk: p });
      },

      async tolak({ usulanId, oleh, waktu }) {
        const d = db();
        const u = cariUsulan(d, usulanId);
        if (u.status !== "menunggu") throw new Error(`Usulan ${usulanId} sudah diputuskan`);
        const persetujuan: Persetujuan = {
          id: idBaru(d, "persetujuan"),
          usulanId,
          keputusan: "tolak",
          hargaFinal: u.hargaLama,
          oleh,
          waktu,
        };
        u.status = "ditolak";
        d.persetujuan.push(persetujuan);
        return salin(persetujuan);
      },

      async batalkan({ usulanId, oleh, waktu }) {
        const d = db();
        const u = cariUsulan(d, usulanId);
        if (u.status === "menunggu") throw new Error(`Usulan ${usulanId} belum diputuskan`);
        if (u.status === "ditolak") {
          if (u.jenisOpsi === "kembalikan" && adaKembalikanMenunggu(d, u.produkId)) {
            throw new Error(`Produk ${u.produkId} sudah punya usulan kembalikan yang menunggu`);
          }
          u.status = "menunggu";
          return salin(u);
        }

        const setuju = d.persetujuan
          .filter((p) => p.usulanId === usulanId && p.keputusan === "setuju")
          .reduce<Persetujuan | null>((m, p) => (!m || p.id > m.id ? p : m), null);
        if (!setuju) throw new Error(`Persetujuan usulan ${usulanId} tidak ditemukan`);
        const r = wajib(
          d.riwayat.find((x) => x.persetujuanId === setuju.id),
          `Riwayat harga persetujuan ${setuju.id} tidak ditemukan`,
        );
        const p = wajib(
          d.produk.find((x) => x.id === r.produkId),
          `Produk ${r.produkId} tidak ditemukan`,
        );
        const adaRiwayatSesudahnya = d.riwayat.some((x) => x.produkId === p.id && x.id > r.id);
        if (p.harga !== r.hargaBaru || p.isiPaket !== r.isiPaketBaru || adaRiwayatSesudahnya) {
          throw new Error("Harga produk sudah berubah lagi sesudah persetujuan ini");
        }

        const pembatalan: Persetujuan = {
          id: idBaru(d, "persetujuan"),
          usulanId,
          keputusan: "tolak",
          hargaFinal: r.hargaLama,
          oleh,
          waktu,
        };
        const balik: RiwayatHarga = {
          id: idBaru(d, "riwayat"),
          persetujuanId: pembatalan.id,
          produkId: p.id,
          hargaLama: p.harga,
          hargaBaru: r.hargaLama,
          isiPaketLama: p.isiPaket,
          isiPaketBaru: r.isiPaketLama,
          waktu,
        };
        d.aktifSebelum[balik.id] = p.aktif;
        p.harga = r.hargaLama;
        p.isiPaket = r.isiPaketLama;
        p.aktif = d.aktifSebelum[r.id] ?? true;
        u.status = "menunggu";
        d.persetujuan.push(pembatalan);
        d.riwayat.push(balik);
        return salin(u);
      },
    },

    riwayat: {
      async listByToko(tokoId) {
        const d = db();
        const milikToko = new Set(d.produk.filter((p) => p.tokoId === tokoId).map((p) => p.id));
        return salin(
          d.riwayat
            .filter((r) => milikToko.has(r.produkId))
            .sort(terbaruDulu((r) => r.waktu))
            .map((r) => {
              const persetujuan = wajib(
                d.persetujuan.find((p) => p.id === r.persetujuanId),
                `Persetujuan ${r.persetujuanId} tidak ditemukan`,
              );
              const usulan = cariUsulan(d, persetujuan.usulanId);
              return { ...r, persetujuan, usulan };
            }),
        );
      },
    },

    demo: {
      async buatTokoDemo() {
        const d = db();
        const tokoId = idBaru(d, "toko");
        const email = `demo-${tokoId}@jagamargin.local`;
        const toko = { id: tokoId, nama: "Toko Contoh", email };
        const akun = {
          id: idBaru(d, "akun"),
          tokoId,
          email,
          passwordHash: hashSandi(randomBytes(24).toString("hex")),
          namaTampil: "Pemilik toko",
          sesiNonce: nonceSesiBaru(),
        };
        d.toko.push(toko);
        d.akun.push(akun);
        isiDataContoh(d, tokoId);
        return salin({ akun, toko });
      },
    },
  };
}
