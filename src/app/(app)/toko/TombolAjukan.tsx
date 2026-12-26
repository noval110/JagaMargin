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
        className="-my-2 inline-flex min-h-11 items-center gap-1.5 font-semibold text-hitam underline decoration-[1.5px] underline-offset-4 hover:no-underline disabled:cursor-not-allowed disabled:text-redup"
      >
        <svg
          viewBox="0 0 24 24"
          className="size-4 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M9 14 4 9l5-5" />
          <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
        </svg>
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
