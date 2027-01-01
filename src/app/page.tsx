import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { BatangUntung, IkonProduk, LegendaBatang, Logo, Tombol, Wadah } from "@/components";
import { formatRupiah } from "@/domain/format";
import { batangContoh } from "./_landing/contoh";
import { SliderUntung } from "./_landing/SliderUntung";
import { TombolCobaDemo } from "./_landing/TombolCobaDemo";

export const metadata: Metadata = {
  title: "JagaMargin — Biaya marketplace naik, untungmu jangan ikut habis",
};

const kelasNav =
  "min-h-11 items-center rounded-sm px-3.5 text-[15px] font-semibold text-pucat transition-colors hover:bg-white/10 hover:text-white";

const LANGKAH = ["Tempel pengumumannya", "Lihat produk yang rugi", "Setujui harga barunya"];

function Sorot({ children }: { children: ReactNode }) {
  return <mark className="rounded-[2px] bg-kuning px-0.5 text-hitam">{children}</mark>;
}

function KartuLangkah({
  nomor,
  judul,
  teks,
  children,
}: {
  nomor: number;
  judul: string;
  teks: string;
  children: ReactNode;
}) {
  return (
    <li className="flex">
      <article className="flex w-full flex-col overflow-hidden rounded-md border-[1.5px] border-hitam bg-white">
        <div className="flex flex-col gap-2 p-5 sm:p-6">
          {/* Nomor dan judul satu teks utuh, "1. Tempel pengumumannya", supaya sama dengan spec. */}
          <h3 className="flex items-center gap-3 font-judul text-[26px] font-bold leading-tight text-hitam sm:text-[28px]">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-sm bg-kuning text-[30px] leading-none">
              {nomor}.
            </span>{" "}
            <span>{judul}</span>
          </h3>
          <p className="text-[15px] leading-relaxed text-reduptua">{teks}</p>
        </div>
        <div className="mt-auto border-t border-garis bg-latarkaki p-5 sm:p-6">{children}</div>
      </article>
    </li>
  );
}

export default function HalamanLanding() {
  const batang = [batangContoh("chino"), batangContoh("kaos"), batangContoh("topi")];

  return (
    <>
      <header data-gelap className="bg-hitam text-white">
        <Wadah>
          <nav aria-label="Utama" className="flex h-16 items-center justify-between gap-4">
            <Logo href="/" gelap />
            <div className="flex items-center gap-1">
              <a href="#cara-kerja" className={`${kelasNav} hidden sm:inline-flex`}>
                Cara kerja
              </a>
              <Link
                href="/masuk"
                className="inline-flex min-h-11 items-center rounded-sm border-[1.5px] border-kuning px-4 text-[15px] font-semibold text-kuning transition-colors hover:bg-kuning hover:text-hitam"
              >
                Masuk
              </Link>
            </div>
          </nav>
        </Wadah>
      </header>

      <main>
        <section className="relative overflow-hidden bg-kuning pb-14 pt-10 sm:pb-20 sm:pt-16">
          {/* Label harga raksasa sebagai latar, bentuk sama dengan logo. */}
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            focusable="false"
            className="pointer-events-none absolute -right-24 -top-16 hidden size-[560px] text-[#F5C400] lg:block"
          >
            <path d="M2 2h14l6 6v14H2z" fill="currentColor" />
          </svg>
          <Wadah>
            <div className="relative grid items-center gap-10 lg:grid-cols-[1.3fr_1fr] lg:gap-14">
              <div>
                <h1 className="font-judul text-[44px] font-bold leading-[0.95] tracking-tight text-hitam sm:text-[60px] xl:text-[68px]">
                  Biaya marketplace naik.
                  <br />
                  Untungmu jangan ikut habis.
                </h1>
                <p className="mt-6 max-w-[34rem] text-[17px] leading-relaxed text-hitam sm:text-[18px]">
                  JagaMargin membaca pengumuman biaya, menemukan produk yang bakal rugi, lalu
                  menyiapkan harga baru untuk kamu setujui.
                </p>
                <div className="mt-8 flex flex-col items-start gap-2.5 sm:flex-row sm:items-center sm:gap-4">
                  <TombolCobaDemo />
                  <p className="text-sm text-hitam">Tanpa mendaftar, pakai toko contoh.</p>
                </div>
                {/* Ringkasan visual tiga langkah; teksnya dibacakan di bagian cara kerja. */}
                <ol aria-hidden="true" className="mt-10 hidden border-t-[1.5px] border-hitam pt-4 sm:grid sm:grid-cols-3 sm:gap-4">
                  {LANGKAH.map((teks, i) => (
                    <li key={teks} className="flex items-baseline gap-2 text-sm font-semibold text-hitam">
                      <span className="font-judul text-[22px] font-bold leading-none">{i + 1}.</span>
                      {teks}
                    </li>
                  ))}
                </ol>
              </div>
              <SliderUntung />
            </div>
          </Wadah>
        </section>

        <section id="cara-kerja" className="scroll-mt-4 bg-latar py-14 sm:py-24">
          <Wadah>
            <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <h2 className="max-w-[44rem] font-judul text-[36px] font-bold leading-[1] tracking-tight text-hitam sm:text-[56px]">
                Dari pengumuman sampai harga baru, tiga langkah
              </h2>
              <LegendaBatang />
            </div>
            <ol className="mt-10 grid gap-5 md:grid-cols-3 lg:gap-6">
              <KartuLangkah
                nomor={1}
                judul="Tempel pengumumannya"
                teks="AI mengambil tarif, kategori, dan tanggal berlaku. Kamu memeriksa hasilnya."
              >
                <blockquote className="rounded-sm border-l-4 border-hitam bg-white px-4 py-3.5 text-[15px] leading-relaxed text-hitam">
                  Mulai <Sorot>1 Januari 2027</Sorot>, biaya administrasi kategori{" "}
                  <Sorot>Fashion</Sorot> berubah dari <Sorot>8%</Sorot> menjadi{" "}
                  <Sorot>15%</Sorot>.
                </blockquote>
              </KartuLangkah>

              <KartuLangkah
                nomor={2}
                judul="Lihat produk yang rugi"
                teks="Garis hitam adalah batas untungmu. Kalau biaya melewatinya, produk itu rugi."
              >
                <div className="flex flex-col gap-3">
                  {batang.map((b) => (
                    <BatangUntung
                      key={b.nama}
                      nama={b.nama}
                      potongan={b.potongan}
                      biayaProses={b.biayaProses}
                      untung={b.untung}
                    />
                  ))}
                </div>
              </KartuLangkah>

              <KartuLangkah
                nomor={3}
                judul="Setujui harga barunya"
                teks="AI menjelaskan alasan tiap usulan. Kamu boleh mengubah atau menolaknya."
              >
                <div className="flex items-center gap-4">
                  <IkonProduk gambar="celana" nama="Celana chino" />
                  <div className="min-w-0">
                    <p className="font-semibold text-hitam">Celana chino</p>
                    <p className="flex flex-wrap items-baseline gap-x-2">
                      <s className="text-sm text-redup">
                        <span className="sr-only">Harga lama </span>
                        {formatRupiah(95000)}
                      </s>
                      <span className="rounded-[3px] bg-kuning px-1.5 font-judul text-[32px] font-bold leading-tight text-hitam">
                        <span className="sr-only">harga baru </span>
                        {formatRupiah(102000)}
                      </span>
                    </p>
                  </div>
                </div>
                {/* Hanya hiasan: inert supaya tidak bisa difokus atau diklik. */}
                <div inert className="mt-4 grid grid-cols-2 gap-3">
                  <Tombol type="button" varian="sekunder" tabIndex={-1}>
                    Tolak
                  </Tombol>
                  <Tombol type="button" tabIndex={-1}>
                    Setujui
                  </Tombol>
                </div>
              </KartuLangkah>
            </ol>
          </Wadah>
        </section>

        <section data-gelap className="bg-hitam py-14 text-white sm:py-24">
          <Wadah>
            <div className="grid gap-8 md:grid-cols-2 md:gap-14">
              <h2 className="font-judul text-[44px] font-bold leading-[0.95] tracking-tight sm:text-[64px]">
                <span className="block text-white">AI mengusulkan.</span>
                <span className="block text-kuning">Kamu yang memutuskan.</span>
              </h2>
              <div className="flex flex-col items-start gap-5 text-[16px] leading-relaxed text-pucat sm:text-[17px]">
                <p className="border-l-4 border-kuning pl-4">
                  AI tidak punya akses untuk mengubah harga. Harga di toko baru berganti setelah
                  kamu menekan Setujui.
                </p>
                <p className="border-l-4 border-white/25 pl-4">
                  Setiap langkah AI dan setiap perubahan harga tercatat. Kalau penjualan turun, kamu
                  bisa mengajukan harga lama lagi.
                </p>
                <div className="mt-2">
                  <TombolCobaDemo varian="kuning" />
                </div>
              </div>
            </div>
          </Wadah>
        </section>
      </main>

      <footer className="border-t border-garis bg-latar py-6">
        <Wadah>
          <div className="flex flex-col gap-2 text-sm text-redup sm:flex-row sm:justify-between">
            <p>JagaMargin, karya untuk Tech League 2026</p>
            <p>Semua toko, produk, dan angka di halaman ini contoh.</p>
          </div>
        </Wadah>
      </footer>
    </>
  );
}
