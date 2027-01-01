"use client";

import { useEffect } from "react";
import { Tombol, Wadah } from "@/components";

export default function GalatAplikasi({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Wadah>
      <div className="py-8 sm:py-10">
        <section
          role="alert"
          className="flex flex-col gap-6 rounded-md border border-t-4 border-garis border-t-merah bg-white p-6 sm:flex-row sm:items-end sm:justify-between sm:p-10"
        >
          <div className="max-w-2xl">
            <h1 className="font-judul text-[36px] font-bold leading-[0.98] tracking-tight text-hitam sm:text-[48px]">
              Terjadi kesalahan.
            </h1>
            <p className="mt-3 text-[16px] leading-normal text-reduptua sm:text-[17px]">
              Halaman ini gagal dimuat. Data tokomu tidak berubah.
            </p>
          </div>
          <Tombol type="button" varian="sekunder" onClick={() => retry()} className="shrink-0">
            Coba lagi
          </Tombol>
        </section>
      </div>
    </Wadah>
  );
}
