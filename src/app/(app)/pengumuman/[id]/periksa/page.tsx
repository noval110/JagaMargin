import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JudulHalaman, Kartu, Wadah } from "@/components";
import { formatPersen, formatRupiah } from "@/domain/format";
import { butuhSesi } from "@/server/auth";
import { isTidakDitemukan } from "@/server/services/galat";
import { getPeriksa } from "@/server/services/pengumuman";
import { FormPeriksa, type NilaiAwal } from "./FormPeriksa";
import { TeksSorotan } from "./TeksSorotan";

export const metadata: Metadata = { title: "Periksa bacaan AI — JagaMargin" };

async function muat(tokoId: number, id: string) {
  if (!/^\d+$/.test(id) || !Number.isSafeInteger(Number(id))) notFound();
  try {
    return await getPeriksa(tokoId, Number(id));
  } catch (e) {
    if (isTidakDitemukan(e)) notFound();
    throw e;
  }
}

export default async function HalamanPeriksa({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sesi = await butuhSesi();
  const { pengumuman, kolom } = await muat(sesi.tokoId, id);

  const awal: NilaiAwal = {
    marketplace: kolom.marketplace ?? "",
    kategori: kolom.kategori ?? "",
    persenLama: kolom.persenLama == null ? "" : formatPersen(kolom.persenLama),
    persenBaru: kolom.persenBaru == null ? "" : formatPersen(kolom.persenBaru),
    tglDiumumkan: kolom.tglDiumumkan ?? "",
    tglBerlaku: kolom.tglBerlaku ?? "",
    biayaTetap: kolom.biayaTetap == null ? "" : formatRupiah(kolom.biayaTetap),
    batasMaksimal: kolom.batasMaksimal == null ? "" : formatRupiah(kolom.batasMaksimal),
  };

  return (
    <Wadah>
      <div className="py-8 sm:py-12">
        <JudulHalaman
          judul="Apakah bacaan AI sudah benar?"
          subjudul="Cocokkan dengan pengumuman aslinya. Angka ini dipakai untuk semua hitungan, jadi betulkan kalau ada yang salah."
        />
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Kartu className="flex flex-col">
            <h2 className="border-b border-garis px-5 py-4 font-judul text-2xl font-bold sm:px-6">
              Pengumuman asli
            </h2>
            <div className="px-5 py-5 sm:px-6">
              <TeksSorotan isi={pengumuman.isi} sorotan={pengumuman.sorotan} />
            </div>
            <p className="border-t border-garis px-5 py-3 text-sm text-redup sm:px-6">
              Bagian kuning adalah kata yang dipakai AI.
            </p>
          </Kartu>
          <FormPeriksa pengumumanId={pengumuman.id} awal={awal} />
        </div>
      </div>
    </Wadah>
  );
}
