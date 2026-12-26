import type { Metadata } from "next";
import Link from "next/link";
import { IkonProduk, JudulHalaman, Kartu, KotakPesan, LabelHarga, TombolLink, Wadah } from "@/components";
import { formatRupiah, formatTanggalTanpaTahun, formatWaktuRiwayat } from "@/domain/format";
import { butuhSesi } from "@/server/auth";
import { getToko, type BarisRiwayat } from "@/server/services/toko";
import { TombolAjukan } from "./TombolAjukan";

export const metadata: Metadata = { title: "Toko — JagaMargin" };

function teksHarga(harga: number, isi: number, tampilIsi: boolean): string {
  if (!tampilIsi) return formatRupiah(harga);
  return `${formatRupiah(harga)} (${isi > 1 ? `paket isi ${isi}` : "satuan"})`;
}

function teksPerubahan(r: BarisRiwayat): string {
  const isiBerubah = r.isiPaketLama !== r.isiPaketBaru;
  return `${teksHarga(r.hargaLama, r.isiPaketLama, isiBerubah)} ke ${teksHarga(r.hargaBaru, r.isiPaketBaru, isiBerubah)}`;
}

function Pembatalan({ r }: { r: BarisRiwayat }) {
  if (r.jenis === "pembatalan") return <span className="text-redup">Dibatalkan</span>;
  if (r.menunggu) {
    return (
      <Link href="/usulan" className="font-semibold text-biru underline underline-offset-2 hover:text-hitam">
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

  return (
    <Wadah>
      <div className="py-10 sm:py-12">
        <JudulHalaman
          judul={judul}
          subjudul="Ini toko simulasi, seperti yang dilihat pembeli. Label kuning menandai harga baru yang kamu setujui."
        />

        {data.kartu.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5" aria-label="Produk di toko">
            {data.kartu.map(({ produk, hargaLama, baru, berhentiJual }) => (
              <li key={produk.id}>
                <Kartu className="flex h-full flex-col gap-3 p-3">
                  <IkonProduk gambar={produk.gambar} nama={produk.nama} ukuran="besar" />
                  <p className="text-[15px] font-semibold leading-snug text-hitam">
                    {produk.nama}
                    {produk.isiPaket > 1 && (
                      <span className="font-normal text-redup"> (paket isi {produk.isiPaket})</span>
                    )}
                  </p>
                  <div className="mt-auto flex flex-col items-start gap-2">
                    {berhentiJual && (
                      <span className="rounded-sm bg-latar px-1.5 py-0.5 text-xs font-semibold text-redup">
                        Berhenti dijual
                      </span>
                    )}
                    <LabelHarga harga={produk.harga} hargaLama={berhentiJual ? undefined : hargaLama} baru={baru} />
                  </div>
                </Kartu>
              </li>
            ))}
          </ul>
        ) : (
          <KotakPesan jenis="info">
            Produk muncul di sini setelah AI selesai menghitung dampak pengumuman biaya.
          </KotakPesan>
        )}

        {data.masihRugi.length > 0 && (
          <div className="mt-6 flex flex-col gap-4 rounded-sm bg-merahmuda px-5 py-4 text-merahtua sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold">{judulRugi}</h2>
              <ul className="mt-1 text-sm">
                {data.masihRugi.map(({ produk, harga, rugi }) => (
                  <li key={produk.id}>
                    <strong>{produk.nama}</strong> tetap {formatRupiah(harga)}, rugi {formatRupiah(rugi)} tiap
                    pesanan.
                  </li>
                ))}
              </ul>
            </div>
            <TombolLink href="/usulan" varian="sekunder" className="shrink-0 border-merahtua! text-merahtua!">
              Lihat usulannya lagi
            </TombolLink>
          </div>
        )}

        <section className="mt-10" aria-labelledby="judul-riwayat">
          <h2 id="judul-riwayat" className="mb-4 font-judul text-[28px] font-bold text-hitam">
            Riwayat perubahan harga
          </h2>

          {data.riwayat.length === 0 ? (
            <KotakPesan jenis="info">
              Belum ada harga yang disetujui. Harga produk baru berubah setelah kamu menekan Setujui di halaman
              Usulan.
            </KotakPesan>
          ) : (
            <>
              <Kartu className="hidden overflow-hidden sm:block">
                <table className="w-full text-left text-[15px]">
                  <thead className="border-b border-garis bg-latar text-sm text-redup">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-semibold">Produk</th>
                      <th scope="col" className="px-5 py-3 font-semibold">Perubahan</th>
                      <th scope="col" className="px-5 py-3 font-semibold">Disetujui</th>
                      <th scope="col" className="px-5 py-3 font-semibold">Pembatalan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.riwayat.map((r) => (
                      <tr key={r.id} className="border-b border-garis last:border-b-0">
                        <th scope="row" className="px-5 py-3 font-semibold text-hitam">{r.produk.nama}</th>
                        <td className="px-5 py-3">{teksPerubahan(r)}</td>
                        <td className="px-5 py-3">
                          {r.oleh}, {formatWaktuRiwayat(r.waktu)}
                        </td>
                        <td className="px-5 py-3">
                          <Pembatalan r={r} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Kartu>

              <ul className="flex flex-col gap-3 sm:hidden">
                {data.riwayat.map((r) => (
                  <li key={r.id}>
                    <Kartu className="p-4">
                      <p className="font-semibold text-hitam">{r.produk.nama}</p>
                      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                        <dt className="text-redup">Perubahan</dt>
                        <dd>{teksPerubahan(r)}</dd>
                        <dt className="text-redup">Disetujui</dt>
                        <dd>
                          {r.oleh}, {formatWaktuRiwayat(r.waktu)}
                        </dd>
                        <dt className="self-center text-redup">Pembatalan</dt>
                        <dd className="self-center">
                          <Pembatalan r={r} />
                        </dd>
                      </dl>
                    </Kartu>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </Wadah>
  );
}
