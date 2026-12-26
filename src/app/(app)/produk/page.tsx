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
      <div className="py-8 sm:py-12">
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

            <Kartu className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-[15px]">
                <thead className="border-b border-garis text-sm text-redup">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">Produk</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Kategori</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Harga</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Modal</th>
                    <th scope="col" className="px-5 py-3 text-right font-semibold">Terjual</th>
                  </tr>
                </thead>
                <tbody>
                  {produk.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-5 py-6 text-redup">
                        Belum ada produk. Tambahkan lewat formulir Tambah produk.
                      </td>
                    </tr>
                  )}
                  {produk.map((p) => (
                    <tr key={p.id} className="border-b border-garis last:border-b-0">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <IkonProduk gambar={p.gambar} nama={p.nama} />
                          <div className="flex flex-col items-start gap-1">
                            <span className={`font-semibold ${p.aktif ? "text-hitam" : "text-redup"}`}>
                              {p.nama}
                              {p.isiPaket > 1 && ` (paket isi ${p.isiPaket})`}
                            </span>
                            {!p.aktif && (
                              <span className="rounded-sm bg-latar px-1.5 py-0.5 text-xs font-semibold text-redup">
                                Berhenti dijual
                              </span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-redup">{p.kategori}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(p.harga)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatRupiah(p.modal)}</td>
                      <td className="px-5 py-3 text-right tabular-nums">{formatAngka(p.terjual)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Kartu>
          </div>

          <Kartu className="p-5 sm:p-6">
            <h2 className="font-judul text-[26px] font-bold leading-tight text-hitam">Tambah produk</h2>
            <FormTambahProduk kategori={daftar.kategori.length > 0 ? daftar.kategori : KATEGORI_BAWAAN} />
          </Kartu>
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
      className={`inline-flex h-11 items-center rounded-sm border px-4 text-sm font-semibold ${
        aktif ? "border-hitam bg-hitam text-white" : "border-garis bg-white text-hitam hover:border-hitam"
      }`}
    >
      {children}
    </Link>
  );
}
