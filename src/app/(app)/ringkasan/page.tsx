import type { Metadata } from "next";
import { BatangUntung, IkonProduk, Kartu, LegendaBatang, TombolLink, Wadah } from "@/components";
import {
  formatAngka,
  formatPersen,
  formatRupiah,
  formatTanggal,
  formatTanggalTanpaTahun,
  formatUntung,
} from "@/domain/format";
import type { Produk } from "@/domain/types";
import { butuhSesi } from "@/server/auth";
import { getRingkasan, type BarisRingkasan, type Ringkasan } from "@/server/services/ringkasan";

export const metadata: Metadata = { title: "Ringkasan — JagaMargin" };

export default async function HalamanRingkasan() {
  const sesi = await butuhSesi();
  const data = await getRingkasan(sesi.tokoId);

  return (
    <Wadah>
      <div className="flex flex-col gap-10 py-8 sm:py-12">
        <Banner data={data} />
        {data.pengumuman && <BagianTerdampak data={data} />}
      </div>
    </Wadah>
  );
}

function Banner({ data }: { data: Ringkasan }) {
  if (!data.pengumuman) {
    return (
      <section className="flex flex-col gap-6 rounded-md bg-kuning p-6 text-hitam sm:flex-row sm:items-end sm:justify-between sm:p-10">
        <div className="max-w-2xl">
          <h1 className="font-judul text-[40px] font-bold leading-[1.02] sm:text-[56px]">
            Belum ada pengumuman biaya
          </h1>
          <p className="mt-3 text-[15px] sm:text-base">
            Tempel pengumuman biaya dari marketplace. JagaMargin akan menunjukkan produk yang bakal rugi.
          </p>
        </div>
        <TombolLink href="/pengumuman" className="shrink-0">
          Tempel pengumuman
        </TombolLink>
      </section>
    );
  }

  const tgl = data.tglBerlaku ? formatTanggal(data.tglBerlaku) : null;
  let baris1: string;
  let baris2: string | null;
  if (data.jumlahRugi === 0) {
    baris1 = "Semua produk masih untung";
    baris2 = tgl ? `${data.sudahBerlaku ? "sejak" : "mulai"} ${tgl}` : null;
  } else if (data.sudahBerlaku) {
    baris1 = `${data.jumlahRugi} produk rugi`;
    baris2 = tgl ? `sejak ${tgl}` : null;
  } else {
    baris1 = `${data.jumlahRugi} produk bakal rugi`;
    baris2 = tgl ? `mulai ${tgl}` : null;
  }
  const tampilkanHari = !data.sudahBerlaku && data.sisaHari !== null;

  return (
    <section className="flex flex-col gap-6 rounded-md bg-kuning p-6 text-hitam sm:flex-row sm:items-end sm:justify-between sm:p-10">
      <div className="max-w-2xl">
        <h1 className="font-judul text-[40px] font-bold leading-[1.02] sm:text-[56px]">
          {baris1}
          {baris2 && (
            <>
              <br />
              {baris2}
            </>
          )}
        </h1>
        <p className="mt-3 text-[15px] sm:text-base">{kalimatTarif(data)}</p>
      </div>
      <div className="flex shrink-0 flex-col items-start gap-4 sm:items-end">
        {tampilkanHari && (
          <p className="flex items-baseline gap-2 sm:flex-col sm:items-end sm:gap-0">
            <span className="font-judul text-[56px] font-bold leading-none sm:text-[72px]">
              {formatAngka(data.sisaHari ?? 0)}
            </span>
            <span className="font-semibold">hari lagi</span>
          </p>
        )}
        {data.tujuanTombol && <TombolLink href={data.tujuanTombol}>Periksa pengumuman</TombolLink>}
      </div>
    </section>
  );
}

function kalimatTarif(data: Ringkasan): string {
  const marketplace = data.marketplace ?? "Marketplace";
  const kategori = data.kategori ?? "";
  const baru = data.persenBaru;
  const lama = data.persenLama;
  if (baru === null) return `${marketplace} mengubah potongan kategori ${kategori}.`;
  if (lama === null) return `${marketplace} mengubah potongan kategori ${kategori} menjadi ${formatPersen(baru)}.`;
  const kerja = baru > lama ? "menaikkan" : baru < lama ? "menurunkan" : "mengubah";
  return `${marketplace} ${kerja} potongan kategori ${kategori} dari ${formatPersen(lama)} menjadi ${formatPersen(baru)}.`;
}

function namaTampil(p: Produk): string {
  return p.isiPaket > 1 ? `${p.nama} (paket isi ${p.isiPaket})` : p.nama;
}

function BagianTerdampak({ data }: { data: Ringkasan }) {
  const kolomBaru = data.tglBerlaku
    ? `${data.sudahBerlaku ? "Sejak" : "Mulai"} ${formatTanggalTanpaTahun(data.tglBerlaku)}`
    : "Tarif baru";

  return (
    <section aria-labelledby="judul-terdampak">
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="judul-terdampak" className="font-judul text-[28px] font-bold leading-tight text-hitam sm:text-[32px]">
            Untung per pesanan, kategori {data.kategori}
          </h2>
          <p className="mt-1 text-redup">
            {data.jumlahTerdampak} dari {data.totalProduk} produk terdampak. Garis hitam adalah batas untung.
          </p>
        </div>
        <LegendaBatang />
      </div>

      {data.baris.length === 0 ? (
        <Kartu className="p-6 text-redup">Tidak ada produk aktif di kategori {data.kategori}.</Kartu>
      ) : (
        <>
          <Kartu className="hidden overflow-hidden sm:block">
            <table className="w-full text-left text-[15px]">
              <thead className="border-b border-garis text-sm text-redup">
                <tr>
                  <th scope="col" className="px-5 py-3 font-semibold">Produk</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Harga</th>
                  <th scope="col" className="px-4 py-3 font-semibold">Sekarang</th>
                  <th scope="col" className="w-[38%] px-5 py-3 font-semibold">{kolomBaru}</th>
                </tr>
              </thead>
              <tbody>
                {data.baris.map((b) => (
                  <tr key={b.produk.id} className="border-b border-garis last:border-b-0">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <IkonProduk gambar={b.produk.gambar} nama={b.produk.nama} />
                        <span className="font-semibold text-hitam">{namaTampil(b.produk)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 tabular-nums">{formatRupiah(b.produk.harga)}</td>
                    <td className="px-4 py-4">
                      <TeksUntung untung={b.untungSekarang} />
                    </td>
                    <td className="px-5 py-4">
                      <BatangBaru baris={b} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Kartu>

          <ul className="flex flex-col gap-3 sm:hidden">
            {data.baris.map((b) => (
              <li key={b.produk.id}>
                <Kartu className="flex flex-col gap-3 p-4">
                  <div className="flex items-center gap-3">
                    <IkonProduk gambar={b.produk.gambar} nama={b.produk.nama} />
                    <div className="min-w-0">
                      <p className="font-semibold text-hitam">{namaTampil(b.produk)}</p>
                      <p className="text-sm text-redup">{formatRupiah(b.produk.harga)}</p>
                    </div>
                  </div>
                  <p className="text-sm">
                    <span className="text-redup">Sekarang: </span>
                    <TeksUntung untung={b.untungSekarang} />
                  </p>
                  <div>
                    <p className="mb-1 text-sm text-redup">{kolomBaru}</p>
                    <BatangBaru baris={b} />
                  </div>
                </Kartu>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function TeksUntung({ untung }: { untung: number }) {
  return (
    <span className={`font-semibold ${untung < 0 ? "text-merah" : "text-biru"}`}>{formatUntung(untung)}</span>
  );
}

/** Nama sudah ada di kolom Produk, jadi label batang hanya menampilkan untung/rugi. */
function BatangBaru({ baris }: { baris: BarisRingkasan }) {
  const { potongan, biayaProses, untung } = baris.batangBaru;
  return (
    <div>
      <p className="mb-1.5 text-right text-sm" aria-hidden="true">
        <TeksUntung untung={untung} />
      </p>
      <BatangUntung
        potongan={potongan}
        biayaProses={biayaProses}
        untung={untung}
        nama={baris.produk.nama}
        label={false}
      />
    </div>
  );
}
