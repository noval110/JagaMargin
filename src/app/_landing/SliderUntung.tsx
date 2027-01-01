"use client";

import { useId, useState } from "react";
import { BatangUntung, IkonProduk, Kartu, LegendaBatang } from "@/components";
import { formatPersen, formatRupiah, formatUntung } from "@/domain/format";
import { hitungUntung } from "@/domain/uang";
import { BIAYA_PROSES_CONTOH, KAOS, tarifContoh } from "./contoh";

export function SliderUntung() {
  const [persen, setPersen] = useState(8);
  const idSlider = useId();
  const hasil = hitungUntung(KAOS, tarifContoh(persen));
  const rugi = hasil.untung < 0;

  return (
    <Kartu tebal className="p-5 shadow-[6px_6px_0_0_#17191F] sm:p-7 sm:shadow-[10px_10px_0_0_#17191F]">
      <div className="flex items-center gap-4">
        <IkonProduk gambar={KAOS.gambar} nama={KAOS.nama} ukuran="sedang" />
        <div className="min-w-0">
          <p className="font-semibold text-hitam">{KAOS.nama}</p>
          <p className="font-judul text-[40px] font-bold leading-none text-hitam">
            {formatRupiah(KAOS.harga)}
          </p>
          <p className="mt-1 text-sm text-redup">
            Modal {formatRupiah(KAOS.modal)}, biaya proses {formatRupiah(BIAYA_PROSES_CONTOH)}
          </p>
        </div>
      </div>

      <div className="mt-6 flex items-baseline justify-between gap-3">
        <label htmlFor={idSlider} className="text-sm font-semibold text-hitam">
          Geser potongan marketplace
        </label>
        <span className="font-judul text-[28px] font-bold leading-none text-hitam" aria-hidden="true">
          {formatPersen(persen)}
        </span>
      </div>
      <input
        id={idSlider}
        type="range"
        min={5}
        max={18}
        step={1}
        value={persen}
        onChange={(e) => setPersen(Number(e.target.value))}
        aria-valuetext={formatPersen(persen)}
        className="mt-1 h-11 w-full cursor-pointer accent-hitam"
      />

      <div className="mt-3">
        <BatangUntung
          nama={KAOS.nama}
          potongan={hasil.potongan}
          biayaProses={hasil.biayaProses}
          untung={hasil.untung}
          label={false}
          tinggi="tebal"
        />
      </div>
      <div className="mt-4">
        <LegendaBatang />
      </div>

      <hr className="my-5 border-garis" />

      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-sm font-semibold text-hitam">Untung tiap pesanan</p>
        <p
          aria-live="polite"
          className={`font-judul text-[40px] font-bold leading-none ${rugi ? "text-merah" : "text-biru"}`}
        >
          {rugi ? formatUntung(hasil.untung) : formatRupiah(hasil.untung)}
        </p>
      </div>
    </Kartu>
  );
}
