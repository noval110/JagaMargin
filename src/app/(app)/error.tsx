"use client";

import { useEffect } from "react";
import { KotakPesan, Tombol, Wadah } from "@/components";

export default function GalatAplikasi({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Wadah>
      <div className="py-8 sm:py-12">
        <KotakPesan
          jenis="error"
          judul="Terjadi kesalahan."
          aksi={
            <Tombol type="button" varian="sekunder" onClick={() => retry()}>
              Coba lagi
            </Tombol>
          }
        >
          Halaman ini gagal dimuat. Data tokomu tidak berubah.
        </KotakPesan>
      </div>
    </Wadah>
  );
}
