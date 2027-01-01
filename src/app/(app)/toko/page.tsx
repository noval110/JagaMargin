import type { Metadata } from "next";
import Link from "next/link";
import { IkonProduk, JudulHalaman, KotakPesan, LabelHarga, TombolLink, Wadah } from "@/components";
import { formatRupiah, formatTanggalTanpaTahun, formatWaktuRiwayat } from "@/domain/format";
import { butuhSesi } from "@/server/auth";
import { getToko, type BarisRiwayat, type KartuToko } from "@/server/services/toko";
import { TombolAjukan } from "./TombolAjukan";

export const metadata: Metadata = { title: "Toko — JagaMargin" };

function teksHarga(harga: number, isi: number, tampilIsi: boolean): string {
  if (!tampilIsi) return formatRupiah(harga);
  return `${formatRupiah(harga)} (${isi > 1 ? `paket isi ${isi}` : "satuan"})`;
}

/** Teksnya tetap "RpX ke RpY"; hanya harga baru yang ditebalkan supaya terbaca seperti mutasi. */
function Perubahan({ r, besar = false }: { r: BarisRiwayat; besar?: boolean }) {
  const isiBerubah = r.isiPaketLama !== r.isiPaketBaru;
  return (
    <span className="tabular-nums">
      <span className="text-redup">{teksHarga(r.hargaLama, r.isiPaketLama, isiBerubah)}</span>
      <span className="text-redup"> ke </span>
      <span
        className={`font-semibold text-hitam ${besar ? "font-judul text-[22px] font-bold leading-none" : ""}`}
      >
        {teksHarga(r.hargaBaru, r.isiPaketBaru, isiBerubah)}
      </span>
    </span>
  );
}

function Pembatalan({ r }: { r: BarisRiwayat }) {
  if (r.jenis === "pembatalan") {
    return (
      <span className="inline-flex rounded-sm bg-abumuda px-2 py-0.5 text-sm font-semibold text-reduptua">
        Dibatalkan
      </span>
    );
  }
  if (r.menunggu) {
    return (
      <Link
        href="/usulan"
        className="-my-2 inline-flex min-h-11 items-center gap-2 font-semibold text-hitam underline underline-offset-4 hover:no-underline"
      >
        <span className="size-2 shrink-0 rounded-full bg-kuning ring-2 ring-hitam/15" aria-hidden="true" />
        Menunggu persetujuan
      </Link>
    );
  }
  if (r.bisaDiajukan) return <TombolAjukan riwayatId={r.id} namaProduk={r.produk.nama} />;
  return <span className="text-redup">–</span>;
}

export default async function HalamanToko() {
  const sesi = await butuhSesi();
  const data = await getToko(sesi.tokoId);

  const judul =
    data.jumlahBerubah > 0 ? `${data.jumlahBerubah} harga di toko sudah berubah` : "Harga di toko belum berubah";
  const judulRugi =
    data.sudahBerlaku || !data.tglBerlaku
      ? "Masih rugi"
      : `Masih rugi mulai ${formatTanggalTanpaTahun(data.tglBerlaku)}`;

  // Harga yang berubah didahulukan supaya terlihat tanpa menggulir; urutan lain tetap dari service.
  const kartu = [...data.kartu].sort((a, b) => Number(b.baru) - Number(a.baru));

  return (
    <Wadah>
      <div className="py-8 sm:py-10">
        <JudulHalaman
          judul={judul}
          subjudul="Ini toko simulasi, seperti yang dilihat pembeli. Label kuning menandai harga baru yang kamu setujui."
        />

        <div className="flex flex-col gap-8 sm:gap-10">
          {kartu.length > 0 ? (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5" aria-label="Produk di toko">
              {kartu.map((k) => (
                <li key={k.produk.id} className="flex">
                  <KartuProduk kartu={k} />
                </li>
              ))}
            </ul>
          ) : (
            <KotakPesan jenis="info">
              Produk muncul di sini setelah AI selesai menghitung dampak pengumuman biaya.
            </KotakPesan>
          )}

          {data.masihRugi.length > 0 && (
            <section
              aria-labelledby="judul-rugi"
              className="flex flex-col gap-4 rounded-md border border-merah/25 bg-merahmuda p-5 text-merahtua sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-6"
            >
              <div className="flex min-w-0 gap-3">
                <svg
                  viewBox="0 0 24 24"
                  className="mt-1 size-5 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M12 3 2 21h20L12 3z" />
                  <path d="M12 10v5" />
                  <path d="M12 18h.01" />
                </svg>
                <div className="min-w-0">
                  <h2 id="judul-rugi" className="font-judul text-[24px] font-bold leading-tight">
                    {judulRugi}
                  </h2>
                  <ul className="mt-1.5 flex flex-col gap-1 text-[15px] tabular-nums">
                    {data.masihRugi.map(({ produk, harga, rugi }) => (
                      <li key={produk.id}>
                        <strong>{produk.nama}</strong> tetap {formatRupiah(harga)}, rugi {formatRupiah(rugi)} tiap
                        pesanan.
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <TombolLink href="/usulan" varian="sekunder" className="shrink-0 border-merahtua! text-merahtua!">
                Lihat usulannya lagi
              </TombolLink>
            </section>
          )}

          <section aria-labelledby="judul-riwayat" className="flex flex-col gap-4">
            <h2 id="judul-riwayat" className="font-judul text-[28px] font-bold leading-tight text-hitam sm:text-[34px]">
              Riwayat perubahan harga
            </h2>

            {data.riwayat.length === 0 ? (
              <KotakPesan jenis="info">
                Belum ada harga yang disetujui. Harga produk baru berubah setelah kamu menekan Setujui di halaman
                Usulan.
              </KotakPesan>
            ) : (
              <div className="overflow-hidden rounded-md border border-garis bg-white">
                <table className="hidden w-full text-left text-[15px] sm:table">
                  <thead className="border-b border-garis text-[13px] text-redup">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-medium">Produk</th>
                      <th scope="col" className="px-4 py-3 font-medium">Perubahan</th>
                      <th scope="col" className="px-4 py-3 font-medium">Disetujui</th>
                      <th scope="col" className="px-5 py-3 font-medium">Pembatalan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.riwayat.map((r) => (
                      <tr key={r.id} className="border-b border-garis last:border-b-0">
                        <th scope="row" className="px-5 py-3 font-normal">
                          <div className="flex items-center gap-3">
                            <IkonProduk gambar={r.produk.gambar} nama={r.produk.nama} />
                            <span className="font-semibold text-hitam">{r.produk.nama}</span>
                          </div>
                        </th>
                        <td className="px-4 py-3">
                          <Perubahan r={r} />
                        </td>
                        <td className="px-4 py-3 text-sm text-redup tabular-nums">
                          {r.oleh}, {formatWaktuRiwayat(r.waktu)}
                        </td>
                        <td className="px-5 py-3">
                          <Pembatalan r={r} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <ul className="divide-y divide-garis sm:hidden" aria-label="Riwayat perubahan harga">
                  {data.riwayat.map((r) => (
                    <li key={r.id} className="flex flex-col gap-2 px-4 py-4">
                      <div className="flex items-start gap-3">
                        <IkonProduk gambar={r.produk.gambar} nama={r.produk.nama} />
                        <dl className="min-w-0 flex-1">
                          <dt className="sr-only">Produk</dt>
                          <dd className="font-semibold leading-snug text-hitam">{r.produk.nama}</dd>
                          <dt className="sr-only">Disetujui</dt>
                          <dd className="text-[13px] text-redup tabular-nums">
                            {r.oleh}, {formatWaktuRiwayat(r.waktu)}
                          </dd>
                          <dt className="sr-only">Perubahan</dt>
                          <dd className="mt-1.5 text-[15px]">
                            <Perubahan r={r} besar />
                          </dd>
                        </dl>
                      </div>
                      {(r.jenis === "pembatalan" || r.menunggu || r.bisaDiajukan) && (
                        <div className="flex min-h-11 items-center pl-[64px] text-[15px]">
                          <span className="sr-only">Pembatalan: </span>
                          <Pembatalan r={r} />
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </div>
    </Wadah>
  );
}

function KartuProduk({ kartu }: { kartu: KartuToko }) {
  const { produk, hargaLama, baru, berhentiJual } = kartu;
  return (
    <div
      className={`flex w-full flex-col gap-3 rounded-md bg-white p-3 ${
        baru ? "border-[1.5px] border-hitam shadow-[0_3px_0_0_var(--color-kuning)]" : "border border-garis"
      }`}
    >
      <div className={berhentiJual ? "opacity-50 grayscale" : undefined}>
        <IkonProduk gambar={produk.gambar} nama={produk.nama} ukuran="besar" />
      </div>
      <p className={`text-[15px] font-semibold leading-snug ${berhentiJual ? "text-redup" : "text-hitam"}`}>
        {produk.nama}
        {produk.isiPaket > 1 && <span className="font-normal text-redup"> (paket isi {produk.isiPaket})</span>}
      </p>
      <div className="mt-auto flex flex-col items-start gap-2">
        {berhentiJual && <LabelBerhenti />}
        <LabelHarga harga={produk.harga} hargaLama={berhentiJual ? undefined : hargaLama} baru={baru} />
      </div>
    </div>
  );
}

function LabelBerhenti() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-sm border border-dashed border-redup px-2 py-0.5 text-xs font-semibold text-reduptua">
      <span className="size-1.5 rounded-full bg-redup" aria-hidden="true" />
      Berhenti dijual
    </span>
  );
}
