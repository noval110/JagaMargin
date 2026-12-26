"use client";

import { useId, useState, useTransition } from "react";
import { aksiSetujui, aksiTolak, aksiUbahPilihan } from "@/app/_aksi/usulan";
import { BatangUntung, IkonProduk, Input, Kartu, Tombol } from "@/components";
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
  const { usulan, produk, tarifBaru, keputusan, hargaBisaDiubah } = kartu;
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

  return (
    <Kartu className="p-5 sm:p-6">
      <article aria-labelledby={`${idInput}-judul`}>
        <div className="flex gap-4">
          <IkonProduk gambar={produk.gambar} nama={produk.nama} ukuran="sedang" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
              <h2 id={`${idInput}-judul`} className="font-judul text-[26px] font-bold leading-tight text-hitam">
                {usulan.judul}
              </h2>
              {keputusan && (
                <p className="flex items-center gap-2 text-sm">
                  <span
                    className={`rounded-sm px-2.5 py-1 font-semibold text-hitam ${
                      keputusan.keputusan === "setuju" ? "bg-kuning" : "bg-abumuda"
                    }`}
                  >
                    {keputusan.keputusan === "setuju" ? "Disetujui" : "Ditolak"}
                  </span>
                  <span className="font-judul text-[22px] font-bold text-hitam">
                    {formatRupiah(keputusan.hargaFinal)}
                  </span>
                </p>
              )}
            </div>
            <p className="mt-1 text-[15px] text-redup">{usulan.alasan}</p>
          </div>
        </div>

        <div className="mt-5">
          {berhentiJual ? (
            <p className="text-sm text-redup">Produk ini tidak dijual lagi kalau usulan disetujui.</p>
          ) : hasil ? (
            <BatangUntung
              nama={paketBerubah && keputusan?.keputusan !== "tolak" ? `${produk.nama} (paket isi ${isiPaket})` : produk.nama}
              potongan={hasil.potongan}
              biayaProses={hasil.biayaProses}
              untung={hasil.untung}
              tinggi="tebal"
            />
          ) : (
            <p className="text-sm text-redup">Isi harga yang sah untuk melihat hasil per pesanan.</p>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 sm:grid-cols-[auto_minmax(0,200px)_auto_1fr] sm:items-start">
          <div>
            <p className="text-sm font-semibold text-hitam">Harga lama</p>
            <p className="flex h-14 items-center font-judul text-[28px] font-bold text-redup">
              <s>{formatRupiah(usulan.hargaLama)}</s>
            </p>
            {paketBerubah && <p className="text-xs text-redup">isi {usulan.isiPaketLama}</p>}
          </div>

          <div className="col-span-2 row-start-2 sm:col-span-1 sm:row-start-auto">
            <label htmlFor={idInput} className="text-sm font-semibold text-hitam">
              Harga baru (Rp)
            </label>
            <Input
              id={idInput}
              besar
              inputMode="numeric"
              autoComplete="off"
              className="mt-1.5"
              value={!menunggu ? formatAngka(keputusan.hargaFinal) : bisaKetik ? teks : formatAngka(usulan.hargaBaru)}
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
            {rugi && hasil && (
              <p id={idPeringatan} className="mt-2 text-sm font-semibold text-merah">
                Harga ini masih rugi {formatRupiah(-hasil.untung)} tiap pesanan.
              </p>
            )}
          </div>

          <div className="col-start-2 row-start-1 sm:col-start-auto sm:row-start-auto">
            <p className="text-sm font-semibold text-hitam">Hasil per pesanan</p>
            <p
              className={`flex h-14 items-center font-judul text-[24px] font-bold ${
                berhentiJual || !hasil ? "text-redup" : hasil.untung < 0 ? "text-merah" : "text-biru"
              }`}
              aria-live="polite"
            >
              {berhentiJual ? "tidak dijual" : hasil ? formatUntung(hasil.untung) : "–"}
            </p>
          </div>

          <div className="col-span-2 grid grid-cols-2 gap-3 sm:col-span-1 sm:flex sm:justify-end sm:pt-8">
            {menunggu ? (
              <>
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
                  onClick={setujui}
                  disabled={memproses || pesanKolom !== null}
                  sedangMemproses={aksiJalan === "setuju"}
                  teksMemproses="Menyetujui…"
                >
                  Setujui
                </Tombol>
              </>
            ) : (
              <Tombol
                varian="sekunder"
                className="col-span-2"
                onClick={() => jalankan("ubah", () => aksiUbahPilihan(usulan.id))}
                disabled={memproses}
                sedangMemproses={aksiJalan === "ubah"}
                teksMemproses="Mengubah…"
              >
                Ubah pilihan
              </Tombol>
            )}
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-sm bg-merahmuda px-4 py-3 text-sm text-merahtua">
            {error}
          </p>
        )}
      </article>
    </Kartu>
  );
}
