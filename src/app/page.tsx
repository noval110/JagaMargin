import type { Metadata } from "next";
import Link from "next/link";
import { BatangUntung, IkonProduk, Kartu, LegendaBatang, Logo, Tombol, Wadah } from "@/components";
import { formatRupiah } from "@/domain/format";
import { batangContoh } from "./_landing/contoh";
import { SliderUntung } from "./_landing/SliderUntung";
import { TombolCobaDemo } from "./_landing/TombolCobaDemo";

export const metadata: Metadata = {
  title: "JagaMargin — Biaya marketplace naik, untungmu jangan ikut habis",
};

const kelasNav =
  "inline-flex min-h-11 items-center rounded-sm px-3 text-[15px] font-semibold text-hitam hover:underline";

function Sorot({ children }: { children: React.ReactNode }) {
  return <mark className="rounded-[2px] bg-kuning px-0.5 text-hitam">{children}</mark>;
}

function JudulLangkah({ judul, teks }: { judul: string; teks: string }) {
  return (
    <div className="mt-5">
      <h3 className="font-judul text-[26px] font-bold leading-tight text-hitam">{judul}</h3>
      <p className="mt-1.5 text-[15px] text-redup">{teks}</p>
    </div>
  );
}

export default function HalamanLanding() {
  const batang = [batangContoh("chino"), batangContoh("kaos"), batangContoh("topi")];

  return (
    <>
      <header className="bg-kuning">
        <Wadah>
          <nav aria-label="Utama" className="flex items-center justify-between gap-4 py-4">
            <Logo href="/" />
            <div className="flex items-center gap-1">
              <a href="#cara-kerja" className={`${kelasNav} hidden sm:inline-flex`}>
                Cara kerja
              </a>
              <Link href="/masuk" className={kelasNav}>
                Masuk
              </Link>
            </div>
          </nav>
        </Wadah>
      </header>

      <main>
        <section className="bg-kuning pb-14 pt-6 sm:pb-20 sm:pt-12">
          <Wadah>
            <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
              <div>
                <h1 className="font-judul text-[44px] font-bold leading-[0.95] tracking-tight text-hitam sm:text-[60px] lg:text-[72px]">
                  Biaya marketplace naik.
                  <br />
                  Untungmu jangan ikut habis.
                </h1>
                <p className="mt-5 max-w-[34rem] text-[17px] leading-relaxed text-hitam">
                  JagaMargin membaca pengumuman biaya, menemukan produk yang bakal rugi, lalu
                  menyiapkan harga baru untuk kamu setujui.
                </p>
                <div className="mt-7 flex flex-col items-start gap-2">
                  <TombolCobaDemo />
                  <p className="text-sm text-hitam">Tanpa mendaftar, pakai toko contoh.</p>
                </div>
              </div>
              <SliderUntung />
            </div>
          </Wadah>
        </section>

        <section id="cara-kerja" className="scroll-mt-4 bg-latar py-14 sm:py-20">
          <Wadah>
            <h2 className="max-w-[40rem] font-judul text-[34px] font-bold leading-tight text-hitam sm:text-[44px]">
              Dari pengumuman sampai harga baru, tiga langkah
            </h2>
            <ol className="mt-8 grid gap-5 md:grid-cols-3">
              <li>
                <Kartu className="flex h-full flex-col p-5">
                  <blockquote className="rounded-sm border border-garis bg-latar p-4 text-[15px] leading-relaxed text-hitam">
                    Mulai <Sorot>1 Januari 2027</Sorot>, biaya administrasi kategori{" "}
                    <Sorot>Fashion</Sorot> berubah dari <Sorot>8%</Sorot> menjadi{" "}
                    <Sorot>15%</Sorot>.
                  </blockquote>
                  <JudulLangkah
                    judul="1. Tempel pengumumannya"
                    teks="AI mengambil tarif, kategori, dan tanggal berlaku. Kamu memeriksa hasilnya."
                  />
                </Kartu>
              </li>
              <li>
                <Kartu className="flex h-full flex-col p-5">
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
                    <LegendaBatang />
                  </div>
                  <JudulLangkah
                    judul="2. Lihat produk yang rugi"
                    teks="Garis hitam adalah batas untungmu. Kalau biaya melewatinya, produk itu rugi."
                  />
                </Kartu>
              </li>
              <li>
                <Kartu className="flex h-full flex-col p-5">
                  <div className="flex items-center gap-4">
                    <IkonProduk gambar="celana" nama="Celana chino" />
                    <div>
                      <p className="font-semibold text-hitam">Celana chino</p>
                      <p className="flex items-baseline gap-2">
                        <s className="text-sm text-redup">
                          <span className="sr-only">Harga lama </span>
                          {formatRupiah(95000)}
                        </s>
                        <span className="font-judul text-[32px] font-bold leading-none text-hitam">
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
                  <JudulLangkah
                    judul="3. Setujui harga barunya"
                    teks="AI menjelaskan alasan tiap usulan. Kamu boleh mengubah atau menolaknya."
                  />
                </Kartu>
              </li>
            </ol>
          </Wadah>
        </section>

        <section data-gelap className="bg-hitam py-14 text-white sm:py-20">
          <Wadah>
            <div className="grid gap-8 md:grid-cols-2 md:gap-14">
              <h2 className="font-judul text-[40px] font-bold leading-[1] sm:text-[56px]">
                <span className="block text-white">AI mengusulkan.</span>
                <span className="block text-kuning">Kamu yang memutuskan.</span>
              </h2>
              <div className="flex flex-col items-start gap-4 text-[16px] leading-relaxed text-[#D5D8DE]">
                <p>
                  AI tidak punya akses untuk mengubah harga. Harga di toko baru berganti setelah
                  kamu menekan Setujui.
                </p>
                <p>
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

      <footer className="bg-latar py-6">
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
