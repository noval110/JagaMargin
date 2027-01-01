"use client";

import { useId, useState, useTransition } from "react";
import { aksiSetujui, aksiTolak, aksiUbahPilihan } from "@/app/_aksi/usulan";
import { BatangUntung, IkonProduk, Input, Tombol } from "@/components";
import { formatAngka, formatRupiah, formatUntung, parseRupiah } from "@/domain/format";
import { hitungUntung } from "@/domain/uang";
import type { KartuUsulan } from "@/server/services/usulan";

const HARGA_MAKS = 1_000_000_000;

type Aksi = "setuju" | "tolak" | "ubah";

/** Pesan kolom harga, atau null kalau harga sah. */
function cekHarga(teks: string, harga: number | null): string | null {
  if (teks.trim() === "") return "Isi harga baru.";
  if (harga === null) return "Tulis harga dengan angka saja, misalnya 102.000.";
  if (harga < 1) return "Harga harus lebih dari 0.";
  if (harga > HARGA_MAKS) return "Harga terlalu besar.";
  return null;
}

/** Ketikan yang hanya berisi angka (dan titik/spasi) diformat ulang jadi "102.000". */
function rapikan(teks: string): string {
  if (!/^[\d.\s]*$/.test(teks)) return teks;
  const angka = teks.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  return angka === "" ? "" : formatAngka(Number(angka));
}

export function KartuPutusan({ kartu }: { kartu: KartuUsulan }) {
  const { usulan, produk, tarifBaru, keputusan, hargaBisaDiubah, batangLama } = kartu;
  const idInput = useId();
  const idPesan = `${idInput}-error`;
  const idPeringatan = `${idInput}-peringatan`;

  const [teks, setTeks] = useState(() => formatAngka(usulan.hargaBaru));
  const [error, setError] = useState<string | null>(null);
  const [aksiJalan, setAksiJalan] = useState<Aksi | null>(null);
  const [memproses, startTransition] = useTransition();

  const menunggu = keputusan === null;
  const bisaKetik = menunggu && hargaBisaDiubah;
  const berhentiJual = usulan.jenisOpsi === "berhenti_jual";

  const hargaKetik = parseRupiah(teks);
  const pesanKolom = bisaKetik ? cekHarga(teks, hargaKetik) : null;

  // Harga yang dipakai untuk pratinjau: harga final kalau sudah diputuskan, ketikan kalau masih menunggu.
  const harga = !menunggu ? keputusan.hargaFinal : bisaKetik ? (pesanKolom ? null : hargaKetik) : usulan.hargaBaru;
  const isiPaket = keputusan?.keputusan === "tolak" ? usulan.isiPaketLama : usulan.isiPaketBaru;
  const hasil = harga !== null && tarifBaru ? hitungUntung({ harga, modal: produk.modal, isiPaket }, tarifBaru) : null;
  const rugi = menunggu && !berhentiJual && hasil !== null && hasil.untung < 0;
  const paketBerubah = usulan.isiPaketBaru !== usulan.isiPaketLama;

  function jalankan(aksi: Aksi, kerja: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    setError(null);
    setAksiJalan(aksi);
    startTransition(async () => {
      try {
        const h = await kerja();
        if (!h.ok) setError(h.error);
      } catch {
        setError("Terjadi kesalahan. Periksa koneksi lalu coba lagi.");
      } finally {
        setAksiJalan(null);
      }
    });
  }

  function setujui() {
    const final = hargaBisaDiubah ? hargaKetik : usulan.hargaBaru;
    if (final === null || pesanKolom) return;
    jalankan("setuju", () => aksiSetujui(usulan.id, final));
  }

  const describedBy = [pesanKolom ? idPesan : null, rugi ? idPeringatan : null].filter(Boolean).join(" ") || undefined;
  const idJudul = `${idInput}-judul`;

  const pesanError = error && (
    <p role="alert" className="rounded-sm bg-merahmuda px-4 py-3 text-sm text-merahtua">
      {error}
    </p>
  );

  // Kartu yang sudah diputuskan menyusut jadi satu baris supaya yang masih menunggu menonjol.
  if (!menunggu) {
    const setuju = keputusan.keputusan === "setuju";
    return (
      <article
        aria-labelledby={idJudul}
        className="flex flex-col gap-3 rounded-md border border-garis bg-white px-4 py-4 sm:px-6"
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <IkonProduk gambar={produk.gambar} nama={produk.nama} />
          <div className="min-w-0 flex-[1_1_220px]">
            <h2 id={idJudul} className="font-judul text-[22px] font-bold leading-tight text-hitam">
              {usulan.judul}
            </h2>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm">
              <span
                className={`rounded-sm px-2.5 py-0.5 font-semibold text-hitam ${setuju ? "bg-kuning" : "bg-abumuda"}`}
              >
                {setuju ? "Disetujui" : "Ditolak"}
              </span>
              <span className="font-judul text-[20px] font-bold text-hitam">{formatRupiah(keputusan.hargaFinal)}</span>
            </p>
          </div>
          <Tombol
            varian="sekunder"
            className="w-full sm:w-auto"
            onClick={() => jalankan("ubah", () => aksiUbahPilihan(usulan.id))}
            disabled={memproses}
            sedangMemproses={aksiJalan === "ubah"}
            teksMemproses="Mengubah…"
          >
            Ubah pilihan
          </Tombol>
        </div>
        {pesanError}
      </article>
    );
  }

  return (
    <article aria-labelledby={idJudul} className="overflow-hidden rounded-md border border-garis bg-white">
      <div className="flex gap-4 px-5 pt-5 sm:px-7 sm:pt-6">
        <IkonProduk gambar={produk.gambar} nama={produk.nama} ukuran="sedang" />
        <div className="min-w-0 flex-1">
          <h2 id={idJudul} className="font-judul text-[26px] font-bold leading-tight text-hitam sm:text-[30px]">
            {usulan.judul}
          </h2>
          <p className="mt-1 text-[15px] leading-relaxed text-reduptua">{usulan.alasan}</p>
        </div>
      </div>

      <div className="px-5 pt-5 pb-6 sm:px-7">
        {berhentiJual ? (
          <p className="text-sm text-redup">Produk ini tidak dijual lagi kalau usulan disetujui.</p>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 sm:gap-6">
            {batangLama && (
              <BatangUntung
                nama={`${produk.nama}, harga lama`}
                teksLabel={paketBerubah ? `Harga lama (isi ${usulan.isiPaketLama})` : "Harga lama"}
                potongan={batangLama.potongan}
                biayaProses={batangLama.biayaProses}
                untung={batangLama.untung}
              />
            )}
            {hasil ? (
              <BatangUntung
                nama={`${produk.nama}, harga baru`}
                teksLabel={paketBerubah ? `Harga baru (paket isi ${isiPaket})` : "Harga baru"}
                potongan={hasil.potongan}
                biayaProses={hasil.biayaProses}
                untung={hasil.untung}
              />
            ) : (
              <p className="self-end text-sm text-redup">Isi harga yang sah untuk melihat hasil per pesanan.</p>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4 border-t border-garis bg-latarkaki px-5 py-5 sm:px-7">
        <div className="grid grid-cols-2 gap-x-4 gap-y-4 sm:flex sm:flex-wrap sm:items-start sm:gap-x-6">
          <div className="order-1 sm:order-none">
            <p className="h-5 text-[13px] text-redup">Harga lama</p>
            <p className="mt-1.5 flex h-12 items-center font-judul text-[28px] font-bold text-redup">
              <s>{formatRupiah(usulan.hargaLama)}</s>
            </p>
          </div>

          <div className="order-3 col-span-2 sm:order-none sm:w-[180px]">
            <label htmlFor={idInput} className="block h-5 text-[13px] text-redup">
              Harga baru (Rp)
            </label>
            <Input
              id={idInput}
              besar
              inputMode="numeric"
              autoComplete="off"
              className="mt-1.5"
              value={bisaKetik ? teks : formatAngka(usulan.hargaBaru)}
              onChange={(e) => setTeks(rapikan(e.target.value))}
              disabled={!bisaKetik || memproses}
              salah={pesanKolom !== null}
              aria-describedby={describedBy}
            />
            {paketBerubah && <p className="mt-1 text-xs text-redup">untuk paket isi {usulan.isiPaketBaru}</p>}
            {pesanKolom && (
              <p id={idPesan} className="mt-2 text-sm text-merah">
                {pesanKolom}
              </p>
            )}
          </div>

          <div className="order-2 sm:order-none">
            <p className="h-5 text-[13px] text-redup">Hasil per pesanan</p>
            <p
              className={`mt-1.5 flex h-12 items-center font-judul text-[22px] font-bold whitespace-nowrap sm:text-[28px] ${
                berhentiJual || !hasil ? "text-redup" : hasil.untung < 0 ? "text-merah" : "text-biru"
              }`}
              aria-live="polite"
            >
              {berhentiJual ? "tidak dijual" : hasil ? formatUntung(hasil.untung) : "–"}
            </p>
          </div>

          <div className="order-4 col-span-2 grid grid-cols-2 gap-3 sm:order-none sm:ml-auto sm:flex sm:pt-[26px]">
            <Tombol
              varian="sekunder"
              onClick={() => jalankan("tolak", () => aksiTolak(usulan.id))}
              disabled={memproses}
              sedangMemproses={aksiJalan === "tolak"}
              teksMemproses="Menolak…"
            >
              Tolak
            </Tombol>
            <Tombol
              className="sm:px-6"
              onClick={setujui}
              disabled={memproses || pesanKolom !== null}
              sedangMemproses={aksiJalan === "setuju"}
              teksMemproses="Menyetujui…"
            >
              Setujui
            </Tombol>
          </div>
        </div>

        {rugi && hasil && (
          <p
            id={idPeringatan}
            className="flex items-start gap-3 rounded-sm bg-merahmuda px-4 py-3 text-sm font-semibold text-merahtua"
          >
            <svg
              viewBox="0 0 24 24"
              className="mt-0.5 size-[18px] shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M12 3 2 21h20L12 3z" />
              <path d="M12 10v5" />
              <path d="M12 18h.01" />
            </svg>
            Harga ini masih rugi {formatRupiah(-hasil.untung)} tiap pesanan.
          </p>
        )}

        {pesanError}
      </div>
    </article>
  );
}
