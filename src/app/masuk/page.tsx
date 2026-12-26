import type { Metadata } from "next";
import { cookies } from "next/headers";
import { BatangUntung, Kartu, KotakPesan, LegendaBatang, Logo } from "@/components";
import { bacaSesi } from "@/server/auth";
import { batangContoh } from "@/app/_landing/contoh";
import { FormMasuk } from "./FormMasuk";

export const metadata: Metadata = {
  title: "Masuk — JagaMargin",
};

// Nama cookie sesi, sama dengan NAMA_COOKIE di src/server/auth.ts.
const COOKIE_SESI = "jm_sesi";

export default async function HalamanMasuk() {
  // Cookie masih ada tetapi tidak sah lagi (kedaluwarsa, atau data demo hilang saat server restart).
  const sesiHabis = (await cookies()).has(COOKIE_SESI) && !(await bacaSesi());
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
          {sesiHabis && (
            <div className="mt-6">
              <KotakPesan jenis="info" judul="Sesimu sudah berakhir.">
                Masuk lagi atau coba demo untuk melanjutkan.
              </KotakPesan>
            </div>
          )}
          <FormMasuk />
        </div>
      </main>
    </div>
  );
}
