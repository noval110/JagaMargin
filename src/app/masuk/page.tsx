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
    <div className="grid min-h-screen md:grid-cols-[1fr_1.05fr]">
      <div className="relative flex flex-col gap-4 overflow-hidden bg-kuning px-5 py-5 sm:px-12 md:gap-10 md:py-12">
        {/* Label harga raksasa sebagai latar, bentuk sama dengan logo. */}
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
          className="pointer-events-none absolute -bottom-32 -right-40 hidden size-[520px] text-[#F5C400] md:block"
        >
          <path d="M2 2h14l6 6v14H2z" fill="currentColor" />
        </svg>
        <div className="relative">
          <Logo href="/" />
        </div>
        <p className="relative font-judul text-[36px] font-bold leading-[0.95] tracking-tight text-hitam md:mt-auto md:text-[60px] lg:text-[76px]">
          Tahu lebih dulu sebelum rugi.
        </p>
        <Kartu
          tebal
          className="relative hidden max-w-[30rem] p-5 shadow-[8px_8px_0_0_#17191F] md:mb-auto md:block sm:p-6"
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
            <LegendaBatang />
          </div>
        </Kartu>
      </div>

      <main className="flex items-start justify-center bg-latar px-5 py-8 sm:px-12 md:items-center md:py-12">
        <div className="w-full max-w-[28rem] overflow-hidden rounded-md border border-garis bg-white">
          <div className="flex flex-col gap-5 px-6 pb-5 pt-7 sm:px-8 sm:pt-8">
            <h1 className="font-judul text-[40px] font-bold leading-none tracking-tight text-hitam">
              Masuk ke tokomu
            </h1>
            {sesiHabis && (
              <KotakPesan jenis="info" judul="Sesimu sudah berakhir.">
                Masuk lagi atau coba demo untuk melanjutkan.
              </KotakPesan>
            )}
          </div>
          <FormMasuk />
        </div>
      </main>
    </div>
  );
}
