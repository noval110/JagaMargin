import { formatRupiah, formatUntung } from "@/domain/format";
import type { Rupiah } from "@/domain/types";

interface BatangUntungProps {
  potongan: Rupiah;
  biayaProses: Rupiah;
  untung: Rupiah;
  nama?: string;
  /** Teks kiri label kalau berbeda dari nama (nama tetap dipakai untuk teks alternatif). */
  teksLabel?: string;
  label?: boolean;
  tinggi?: "normal" | "tebal";
}

/** Posisi garis batas (persen lebar). Tetap di semua baris supaya batang sejajar. */
const GARIS = 80;

export function BatangUntung({
  potongan,
  biayaProses,
  untung,
  nama,
  teksLabel,
  label = true,
  tinggi = "normal",
}: BatangUntungProps) {
  const sisa = potongan + biayaProses + untung;
  const rugi = untung < 0;

  let kuning = 0;
  let abu = 0;
  let biru = 0;
  let mulaiRugi = 0;
  let lebarRugi = 0;

  if (sisa <= 0) {
    lebarRugi = 100;
  } else {
    const skala = GARIS / sisa;
    const ujungPotongan = Math.max(0, potongan) * skala;
    const ujungBiaya = ujungPotongan + Math.max(0, biayaProses) * skala;
    kuning = Math.min(ujungPotongan, GARIS);
    abu = Math.min(ujungBiaya, GARIS) - kuning;
    if (rugi) {
      mulaiRugi = GARIS;
      lebarRugi = Math.min(ujungBiaya, 100) - GARIS;
    } else {
      biru = GARIS - kuning - abu;
    }
  }

  const teksAlt =
    `${nama ? `${nama}: ` : ""}potongan ${formatRupiah(potongan)}, ` +
    `biaya proses ${formatRupiah(biayaProses)}, ${formatUntung(untung)}`;
  const tinggiBatang = tinggi === "tebal" ? "h-6" : "h-4";

  return (
    <div className="w-full">
      {label && (
        <div className="mb-2 flex items-baseline justify-between gap-3 text-sm" aria-hidden="true">
          <span className="truncate text-reduptua">{teksLabel ?? nama}</span>
          <span className={`shrink-0 font-semibold ${rugi ? "text-merah" : "text-biru"}`}>
            {formatUntung(untung)}
          </span>
        </div>
      )}
      <div role="img" aria-label={teksAlt} className={`relative w-full ${tinggiBatang}`}>
        <div className="absolute inset-y-0 left-0 bg-kuning" style={{ width: `${kuning}%` }} />
        <div
          className="absolute inset-y-0 bg-abu"
          style={{ left: `${kuning}%`, width: `${abu}%` }}
        />
        <div
          className="absolute inset-y-0 bg-biru"
          style={{ left: `${kuning + abu}%`, width: `${biru}%` }}
        />
        {lebarRugi > 0 && (
          <div
            className="pola-rugi absolute inset-y-0"
            style={{ left: `${mulaiRugi}%`, width: `${lebarRugi}%` }}
          />
        )}
        <div
          className="absolute -inset-y-1 w-[3px] -translate-x-1/2 bg-hitam"
          style={{ left: `${GARIS}%` }}
        />
      </div>
    </div>
  );
}
