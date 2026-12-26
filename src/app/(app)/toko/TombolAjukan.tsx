"use client";

import { useState, useTransition } from "react";
import { aksiAjukanHargaLama } from "@/app/_aksi/toko";

export function TombolAjukan({ riwayatId, namaProduk }: { riwayatId: number; namaProduk: string }) {
  const [memproses, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function ajukan() {
    setError(null);
    startTransition(async () => {
      try {
        const h = await aksiAjukanHargaLama(riwayatId);
        if (!h.ok) setError(h.error);
      } catch {
        setError("Terjadi kesalahan. Periksa koneksi lalu coba lagi.");
      }
    });
  }

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={ajukan}
        disabled={memproses}
        aria-busy={memproses || undefined}
        aria-label={`Ajukan harga lama ${namaProduk}`}
        className="-my-2 min-h-11 font-semibold text-biru underline underline-offset-2 hover:text-hitam disabled:cursor-not-allowed disabled:text-redup"
      >
        {memproses ? "Mengajukan…" : "Ajukan harga lama"}
      </button>
      {error && (
        <span role="alert" className="text-sm text-merah">
          {error}
        </span>
      )}
    </span>
  );
}
