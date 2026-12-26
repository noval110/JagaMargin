import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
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
import { getUsulan, type DataUsulan, type KartuUsulan } from "@/server/services/usulan";

export const metadata: Metadata = { title: "Ringkasan — JagaMargin" };

export default async function HalamanRingkasan() {
  const sesi = await butuhSesi();
  const [data, usulan] = await Promise.all([getRingkasan(sesi.tokoId), getUsulan(sesi.tokoId)]);

  return (
    <Wadah>
      <div className="flex flex-col gap-8 py-8 sm:gap-10 sm:py-10">
        <Banner data={data} />
        {data.pengumuman && (
          <>
            <StripAngka data={data} jumlahMenunggu={usulan.jumlahMenunggu} />
            <BagianTerdampak data={data} usulan={usulanPerProduk(data, usulan)} />
          </>
        )}
      </div>
    </Wadah>
  );
}

/** Usulan dari analisis pengumuman yang sama dengan ringkasan, per produk. */
function usulanPerProduk(data: Ringkasan, usulan: DataUsulan): Map<number, KartuUsulan> {
  const peta = new Map<number, KartuUsulan>();
  if (!data.pengumuman || usulan.pengumumanId !== data.pengumuman.id) return peta;
  for (const k of usulan.kartu) {
    if (k.usulan.jenisOpsi === "kembalikan" || peta.has(k.produk.id)) continue;
    peta.set(k.produk.id, k);
  }
  return peta;
}

function Banner({ data }: { data: Ringkasan }) {
  if (!data.pengumuman) {
    return (
      <section className="flex flex-col gap-6 rounded-md bg-kuning p-6 text-hitam sm:flex-row sm:items-end sm:justify-between sm:p-10">
        <div className="max-w-2xl">
          <h1 className="font-judul text-[40px] font-bold leading-[0.98] sm:text-[60px]">
            Belum ada pengumuman biaya
          </h1>
          <p className="mt-4 text-[16px] leading-normal sm:text-[17px]">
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
    <section className="flex flex-col overflow-hidden rounded-md bg-kuning text-hitam lg:flex-row">
      <div className="flex flex-1 flex-col items-start gap-4 p-6 sm:p-10">
        <h1 className="font-judul text-[40px] font-bold leading-[0.98] sm:text-[64px] sm:leading-[0.95]">
          {baris1}
          {baris2 && (
            <>
              <br />
              {baris2}
            </>
          )}
        </h1>
        <p className="max-w-[560px] text-[16px] leading-normal sm:text-[17px]">{kalimatTarif(data)}</p>
        {data.tujuanTombol && (
          <TombolLink href={data.tujuanTombol} className="mt-2">
            Periksa pengumuman
          </TombolLink>
        )}
      </div>
      {tampilkanHari && (
        <div
          data-gelap
          className="flex items-baseline gap-3 bg-hitam px-6 py-5 sm:px-10 lg:w-[300px] lg:shrink-0 lg:flex-col lg:justify-center lg:gap-1 lg:py-10"
        >
          <span className="font-judul text-[64px] font-bold leading-[0.85] text-kuning tabular-nums lg:text-[120px]">
            {formatAngka(data.sisaHari ?? 0)}
          </span>
          <span className="text-[18px] font-semibold text-white">hari lagi</span>
        </div>
      )}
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

function StripAngka({ data, jumlahMenunggu }: { data: Ringkasan; jumlahMenunggu: number }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-3 sm:gap-4">
      <Angka nilai={formatAngka(data.jumlahTerdampak)} tambahan={`dari ${formatAngka(data.totalProduk)}`}>
        produk terdampak
      </Angka>
      <Angka nilai={formatAngka(data.jumlahRugi)} merah={data.jumlahRugi > 0}>
        {data.sudahBerlaku ? "produk rugi" : "produk bakal rugi"}
      </Angka>
      <Angka nilai={formatAngka(jumlahMenunggu)}>usulan menunggu</Angka>
    </ul>
  );
}

function Angka({
  nilai,
  tambahan,
  merah = false,
  children,
}: {
  nilai: string;
  tambahan?: string;
  merah?: boolean;
  children: ReactNode;
}) {
  return (
    <li className="flex items-baseline gap-x-3 rounded-md border border-garis bg-white px-5 py-4 sm:flex-col sm:px-6 sm:py-5">
      <span className={`font-judul text-[36px] font-bold leading-none sm:text-[44px] ${merah ? "text-merah" : "text-hitam"}`}>
        {nilai}
        {tambahan && <span className="text-[20px] text-redup sm:text-[22px]"> {tambahan}</span>}
      </span>
      <span className="text-sm text-redup sm:mt-1.5">{children}</span>
    </li>
  );
}

function namaTampil(p: Produk): string {
  return p.isiPaket > 1 ? `${p.nama} (paket isi ${p.isiPaket})` : p.nama;
}

function BagianTerdampak({ data, usulan }: { data: Ringkasan; usulan: Map<number, KartuUsulan> }) {
  const kolomBaru = data.tglBerlaku
    ? `${data.sudahBerlaku ? "Sejak" : "Mulai"} ${formatTanggalTanpaTahun(data.tglBerlaku)}`
    : "Tarif baru";
  const rugi = data.baris.filter((b) => b.batangBaru.untung < 0);
  const untung = data.baris.filter((b) => b.batangBaru.untung >= 0);

  return (
    <section aria-labelledby="judul-terdampak" className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 id="judul-terdampak" className="font-judul text-[28px] font-bold leading-tight text-hitam sm:text-[34px]">
            Untung per pesanan, kategori {data.kategori}
          </h2>
          <p className="mt-1 text-reduptua">
            {data.jumlahTerdampak} dari {data.totalProduk} produk terdampak. Garis hitam adalah batas untung.
          </p>
        </div>
        <LegendaBatang />
      </div>

      {data.baris.length === 0 ? (
        <Kartu className="p-6 text-redup">Tidak ada produk aktif di kategori {data.kategori}.</Kartu>
      ) : (
        <>
          {rugi.length > 0 && (
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {rugi.map((b) => (
                <li key={b.produk.id} className="flex">
                  <KartuRugi baris={b} kolomBaru={kolomBaru} usulan={usulan.get(b.produk.id)} />
                </li>
              ))}
            </ul>
          )}
          {untung.length > 0 && <DaftarUntung baris={untung} kolomBaru={kolomBaru} />}
        </>
      )}
    </section>
  );
}

function KartuRugi({
  baris,
  kolomBaru,
  usulan,
}: {
  baris: BarisRingkasan;
  kolomBaru: string;
  usulan: KartuUsulan | undefined;
}) {
  const { produk, untungSekarang, batangBaru } = baris;
  return (
    <article
      aria-label={namaTampil(produk)}
      className="flex w-full flex-col gap-4 rounded-md border border-t-4 border-garis border-t-merah bg-white p-5"
    >
      <div className="flex items-center gap-3">
        <IkonProduk gambar={produk.gambar} nama={produk.nama} />
        <div className="min-w-0 flex-1">
          <p className="text-[17px] font-bold leading-snug text-hitam">{namaTampil(produk)}</p>
          <p className="text-[15px] text-redup">{formatRupiah(produk.harga)}</p>
        </div>
      </div>

      <dl className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <div>
          <dt className="text-xs text-redup">Sekarang</dt>
          <dd>
            <TeksUntung untung={untungSekarang} />
          </dd>
        </div>
        <div>
          <dt className="text-xs text-redup">{kolomBaru}</dt>
          <dd
            className={`font-judul text-[30px] font-bold leading-none ${
              batangBaru.untung < 0 ? "text-merah" : "text-biru"
            }`}
          >
            {formatUntung(batangBaru.untung)}
          </dd>
        </div>
      </dl>

      <BatangUntung
        potongan={batangBaru.potongan}
        biayaProses={batangBaru.biayaProses}
        untung={batangBaru.untung}
        nama={produk.nama}
        label={false}
      />

      {usulan && <BarisUsulan kartu={usulan} />}
    </article>
  );
}

function BarisUsulan({ kartu }: { kartu: KartuUsulan }) {
  const { usulan, keputusan, untungBaru } = kartu;
  return (
    <div className="mt-auto border-t border-garis pt-4 text-sm">
      <Link href="/usulan" className="font-semibold text-hitam underline underline-offset-4 hover:no-underline">
        {usulan.judul}
      </Link>
      {keputusan ? (
        <p className="mt-2 flex flex-wrap items-center gap-2">
          <span
            className={`rounded-sm px-2 py-0.5 font-semibold text-hitam ${
              keputusan.keputusan === "setuju" ? "bg-kuning" : "bg-abumuda"
            }`}
          >
            {keputusan.keputusan === "setuju" ? "Disetujui" : "Ditolak"}
          </span>
          <span className="font-semibold text-hitam">{formatRupiah(keputusan.hargaFinal)}</span>
        </p>
      ) : (
        usulan.jenisOpsi !== "berhenti_jual" && (
          <p className="mt-1.5 text-redup">
            Harga baru <span className="font-semibold text-hitam">{formatRupiah(usulan.hargaBaru)}</span>
            {untungBaru !== null && (
              <>
                , <TeksUntung untung={untungBaru} />
              </>
            )}
          </p>
        )
      )}
    </div>
  );
}

function DaftarUntung({ baris, kolomBaru }: { baris: BarisRingkasan[]; kolomBaru: string }) {
  return (
    <>
      <Kartu className="hidden overflow-hidden sm:block">
        <table className="w-full text-left text-[15px]">
          <thead className="border-b border-garis text-[13px] text-redup">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">Produk</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Harga</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Sekarang</th>
              <th scope="col" className="w-[36%] px-5 py-3 font-medium">{kolomBaru}</th>
            </tr>
          </thead>
          <tbody>
            {baris.map((b) => (
              <tr key={b.produk.id} className="border-b border-garis last:border-b-0">
                <th scope="row" className="px-5 py-3.5 font-normal">
                  <div className="flex items-center gap-3">
                    <IkonProduk gambar={b.produk.gambar} nama={b.produk.nama} />
                    <span className="font-semibold text-hitam">{namaTampil(b.produk)}</span>
                  </div>
                </th>
                <td className="px-4 py-3.5 text-right">{formatRupiah(b.produk.harga)}</td>
                <td className="px-4 py-3.5 text-right">
                  <TeksUntung untung={b.untungSekarang} />
                </td>
                <td className="px-5 py-3.5">
                  <BatangBaru baris={b} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Kartu>

      <ul className="flex flex-col gap-3 sm:hidden">
        {baris.map((b) => (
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
