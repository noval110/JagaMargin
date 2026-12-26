import type { Metadata } from "next";
import { BatangUntung, Kartu, LegendaBatang, Logo } from "@/components";
import { batangContoh } from "@/app/_landing/contoh";
import { FormMasuk } from "./FormMasuk";

export const metadata: Metadata = {
  title: "Masuk — JagaMargin",
};

export default function HalamanMasuk() {
  const batang = [batangContoh("chino"), batangContoh("topi")];

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="flex flex-col gap-4 bg-kuning px-5 py-6 sm:px-12 md:gap-10 md:py-12">
        <Logo href="/" />
        <p className="font-judul text-[36px] font-bold leading-[0.95] tracking-tight text-hitam md:text-[60px] lg:text-[72px]">
          Tahu lebih dulu sebelum rugi.
        </p>
        <Kartu tebal className="hidden max-w-[30rem] p-5 md:block">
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
        </Kartu>
      </div>

      <main className="flex items-start justify-center bg-white px-5 py-10 sm:px-12 md:items-center">
        <div className="w-full max-w-[26rem]">
          <h1 className="font-judul text-[40px] font-bold leading-tight text-hitam">
            Masuk ke tokomu
          </h1>
          <FormMasuk />
        </div>
      </main>
    </div>
  );
}
