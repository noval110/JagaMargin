import type { Metadata } from "next";
import Link from "next/link";
import { IkonProduk, JudulHalaman, Kartu, Wadah } from "@/components";
import { formatAngka, formatRupiah } from "@/domain/format";
import { butuhSesi } from "@/server/auth";
import { listProduk } from "@/server/services/produk";
import { FormTambahProduk } from "./FormTambahProduk";

export const metadata: Metadata = { title: "Produk — JagaMargin" };

// Daftar kategori berasal dari produk yang ada; toko tanpa produk tetap butuh pilihan di form.
const KATEGORI_BAWAAN = ["Fashion", "Rumah tangga", "Kecantikan", "Alat tulis"];

interface HalamanProdukProps {
  searchParams: Promise<{ kategori?: string | string[] }>;
}

export default async function HalamanProduk({ searchParams }: HalamanProdukProps) {
  const sesi = await butuhSesi();
  const [{ kategori: paramKategori }, daftar] = await Promise.all([searchParams, listProduk(sesi.tokoId)]);

  const diminta = (Array.isArray(paramKategori) ? paramKategori[0] : paramKategori)?.trim().toLowerCase();
  // Kategori yang tidak dikenal diperlakukan sebagai "Semua" supaya tabel tidak kosong tanpa alasan.
  const aktif = diminta ? (daftar.kategori.find((k) => k.toLowerCase() === diminta) ?? null) : null;
  const produk = aktif ? daftar.produk.filter((p) => p.kategori === aktif) : daftar.produk;

  return (
    <Wadah>
      <div className="py-8 sm:py-10">
        <JudulHalaman
          judul="Produk di tokomu"
          subjudul="Isi modal tiap produk supaya untungnya bisa dihitung. Hanya kamu yang bisa melihat angka modal."
        />

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="flex min-w-0 flex-col gap-4">
            <nav aria-label="Filter kategori">
              <ul className="flex flex-wrap gap-2">
                <li>
                  <TautanFilter href="/produk" aktif={aktif === null}>
                    Semua
                  </TautanFilter>
                </li>
                {daftar.kategori.map((k) => (
                  <li key={k}>
                    <TautanFilter href={`/produk?kategori=${encodeURIComponent(k)}`} aktif={aktif === k}>
                      {k}
                    </TautanFilter>
                  </li>
                ))}
              </ul>
            </nav>

            <Kartu className="hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[600px] text-left text-[15px]">
                <thead className="border-b border-garis text-[13px] text-redup">
                  <tr>
                    <th scope="col" className="sticky left-0 bg-white px-5 py-3 font-medium sm:static">Produk</th>
                    <th scope="col" className="px-4 py-3 font-medium">Kategori</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Harga</th>
                    <th scope="col" className="px-4 py-3 text-right font-medium">Modal</th>
                    <th scope="col" className="px-5 py-3 text-right font-medium">Terjual</th>
                  </tr>
                </thead>
                <tbody>
                  {produk.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-redup">
                        Belum ada produk. Tambahkan lewat formulir Tambah produk.
                      </td>
                    </tr>
                  )}
                  {produk.map((p) => (
                    <tr key={p.id} className="border-b border-garis last:border-b-0">
                      <th scope="row" className="px-5 py-2.5 font-normal">
                        <div className="flex items-center gap-3">
                          <span className={p.aktif ? undefined : "opacity-50 grayscale"}>
                            <IkonProduk gambar={p.gambar} nama={p.nama} />
                          </span>
                          <div className="flex min-w-0 flex-col items-start gap-1">
                            <span className={`font-semibold leading-snug ${p.aktif ? "text-hitam" : "text-redup"}`}>
                              {p.nama}
                              {p.isiPaket > 1 && (
                                <span className="font-normal text-redup"> (paket isi {p.isiPaket})</span>
                              )}
                            </span>
                            {!p.aktif && <LabelBerhenti />}
                          </div>
                        </div>
                      </th>
                      <td className="px-4 py-2.5">
                        <span className="inline-flex rounded-sm bg-abumuda px-2 py-0.5 text-[13px] whitespace-nowrap text-reduptua">
                          {p.kategori}
                        </span>
                      </td>
                      <td className={`px-4 py-2.5 text-right font-semibold tabular-nums ${p.aktif ? "text-hitam" : "text-redup"}`}>
                        {formatRupiah(p.harga)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-reduptua tabular-nums">{formatRupiah(p.modal)}</td>
                      <td className="px-5 py-2.5 text-right text-reduptua tabular-nums">{formatAngka(p.terjual)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Kartu>

            <Kartu className="sm:hidden">
              {produk.length === 0 ? (
                <p className="px-4 py-6 text-redup">Belum ada produk. Tambahkan lewat formulir Tambah produk.</p>
              ) : (
                <ul className="divide-y divide-garis" aria-label="Produk di tokomu">
                  {produk.map((p) => (
                    <li key={p.id} className="flex flex-col gap-3 px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className={p.aktif ? undefined : "opacity-50 grayscale"}>
                          <IkonProduk gambar={p.gambar} nama={p.nama} />
                        </span>
                        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
                          <span className={`font-semibold leading-snug ${p.aktif ? "text-hitam" : "text-redup"}`}>
                            {p.nama}
                            {p.isiPaket > 1 && <span className="font-normal text-redup"> (paket isi {p.isiPaket})</span>}
                          </span>
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="sr-only">Kategori: </span>
                            <span className="rounded-sm bg-abumuda px-2 py-0.5 text-[13px] text-reduptua">{p.kategori}</span>
                            {!p.aktif && <LabelBerhenti />}
                          </span>
                        </div>
                      </div>
                      <dl className="grid grid-cols-3 gap-2 tabular-nums">
                        <div>
                          <dt className="text-xs text-redup">Harga</dt>
                          <dd className={`font-semibold ${p.aktif ? "text-hitam" : "text-redup"}`}>{formatRupiah(p.harga)}</dd>
                        </div>
                        <div>
                          <dt className="text-xs text-redup">Modal</dt>
                          <dd className="text-reduptua">{formatRupiah(p.modal)}</dd>
                        </div>
                        <div className="text-right">
                          <dt className="text-xs text-redup">Terjual</dt>
                          <dd className="text-reduptua">{formatAngka(p.terjual)}</dd>
                        </div>
                      </dl>
                    </li>
                  ))}
                </ul>
              )}
            </Kartu>
          </div>

          <section
            aria-labelledby="judul-tambah"
            className="overflow-hidden rounded-md border border-garis bg-white lg:sticky lg:top-6"
          >
            <div className="h-1 bg-kuning" aria-hidden="true" />
            <div className="p-5 sm:p-6">
              <h2 id="judul-tambah" className="font-judul text-[28px] font-bold leading-tight text-hitam">
                Tambah produk
              </h2>
              <FormTambahProduk kategori={daftar.kategori.length > 0 ? daftar.kategori : KATEGORI_BAWAAN} />
            </div>
          </section>
        </div>
      </div>
    </Wadah>
  );
}

function TautanFilter({ href, aktif, children }: { href: string; aktif: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={aktif ? "page" : undefined}
      className={`inline-flex min-h-11 items-center rounded-sm border px-4 text-sm font-semibold transition-colors ${
        aktif ? "border-hitam bg-hitam text-white" : "border-garis bg-white text-hitam hover:border-hitam"
      }`}
    >
      {children}
    </Link>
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
