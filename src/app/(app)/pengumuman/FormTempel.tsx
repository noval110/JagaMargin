"use client";

import { useActionState, useRef, useState } from "react";
import { aksiBacaPengumuman, type StateBaca } from "@/app/_aksi/pengumuman";
import { KotakPesan, TextArea, Tombol, kelasTombol } from "@/components";
import { CONTOH } from "./teksContoh";

const MAKS_PDF = 5 * 1024 * 1024;

const PDF_TERLALU_BESAR = {
  judul: "Berkas PDF terlalu besar.",
  pesan: "Ukuran berkas maksimal 5 MB. Tidak ada data yang disimpan.",
};

// Teks sama dengan PESAN_BACA.pdf_tidak_valid di server; isi berkas tetap dicek ulang di server.
const BUKAN_PDF = {
  judul: "Berkas ini bukan PDF.",
  pesan: "Pilih berkas .pdf yang bisa dibuka. Tidak ada data yang disimpan.",
};

export function FormTempel() {
  const [state, aksi, memproses] = useActionState<StateBaca, FormData>(aksiBacaPengumuman, {});
  const [teks, setTeks] = useState("");
  // Pilihan berkas diikat ke state saat dipilih: React mengosongkan input file setelah aksi
  // selesai, jadi nama berkas hanya ditampilkan selama state aksi belum berganti.
  const [pilihan, setPilihan] = useState<{ nama: string; state: StateBaca } | null>(null);
  const [galatKlien, setGalatKlien] = useState<{ judul: string; pesan: string; state: StateBaca } | null>(
    null,
  );
  const inputBerkas = useRef<HTMLInputElement>(null);

  const namaBerkas = pilihan?.state === state ? pilihan.nama : null;
  const galat =
    galatKlien?.state === state ? galatKlien : state.judul ? { judul: state.judul, pesan: state.pesan } : null;

  function kosongkanBerkas() {
    if (inputBerkas.current) inputBerkas.current.value = "";
    setPilihan(null);
  }

  function pilihBerkas(e: React.ChangeEvent<HTMLInputElement>) {
    const berkas = e.target.files?.[0];
    if (!berkas) {
      setPilihan(null);
      return;
    }
    const galatBerkas =
      berkas.type !== "application/pdf" && !berkas.name.toLowerCase().endsWith(".pdf")
        ? BUKAN_PDF
        : berkas.size > MAKS_PDF
          ? PDF_TERLALU_BESAR
          : null;
    if (galatBerkas) {
      e.target.value = "";
      setPilihan(null);
      setGalatKlien({ ...galatBerkas, state });
      return;
    }
    setGalatKlien(null);
    setPilihan({ nama: berkas.name, state });
  }

  return (
    <form action={aksi} className="min-w-0">
      <div className="overflow-hidden rounded-md border border-garis bg-white">
        <div className="px-5 pt-5 pb-5 sm:px-6 sm:pt-6">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label htmlFor="teks" className="font-judul text-[26px] font-bold leading-tight">
              Isi pengumuman
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11.5px] font-medium tracking-[0.06em] text-redup uppercase">
                Coba contoh:
              </span>
              {CONTOH.map((c) => (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => {
                    setTeks(c.teks);
                    setGalatKlien(null);
                  }}
                  className="min-h-11 rounded-full border border-garis bg-latarkaki px-3.5 text-sm font-semibold text-hitam transition-colors hover:border-hitam hover:bg-white sm:min-h-9"
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          <TextArea
            id="teks"
            name="teks"
            value={teks}
            onChange={(e) => setTeks(e.target.value)}
            placeholder="Tempel pengumuman dari Seller Center, email, atau grup seller"
            salah={!!galat}
            aria-describedby={galat ? "teks-error" : undefined}
            className="h-[300px] resize-y bg-latarkaki! focus:bg-white!"
          />

          {galat && (
            <div id="teks-error" className="mt-3">
              <KotakPesan jenis="error" judul={galat.judul}>
                {galat.pesan}
              </KotakPesan>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-garis bg-latarkaki px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <input
              ref={inputBerkas}
              id="pdf"
              name="pdf"
              type="file"
              accept="application/pdf,.pdf"
              onChange={pilihBerkas}
              className="peer sr-only"
            />
            <label
              htmlFor="pdf"
              className={`${kelasTombol("garis-putus")} w-full cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-biru sm:w-auto`}
            >
              Atau pilih berkas PDF
            </label>
            {namaBerkas && (
              <span className="flex min-w-0 max-w-full items-center gap-2 rounded-sm border border-garis bg-white py-0.5 pr-1 pl-3 text-sm">
                <span className="truncate font-mono text-[13px]" title={namaBerkas}>
                  {namaBerkas}
                </span>
                <button
                  type="button"
                  onClick={kosongkanBerkas}
                  className="min-h-11 shrink-0 px-2 font-semibold underline underline-offset-2 sm:min-h-9"
                  aria-label={`Hapus pilihan berkas ${namaBerkas}`}
                >
                  Hapus
                </button>
              </span>
            )}
          </div>
          <Tombol type="submit" sedangMemproses={memproses} teksMemproses="Membaca…" className="sm:shrink-0">
            Baca dengan AI
          </Tombol>
        </div>
      </div>
    </form>
  );
}
