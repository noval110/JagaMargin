import { formatRupiah } from "@/domain/format";
import type { Rupiah } from "@/domain/types";

interface LabelHargaProps {
  harga: Rupiah;
  hargaLama?: Rupiah;
  baru?: boolean;
}

export function LabelHarga({ harga, hargaLama, baru = false }: LabelHargaProps) {
  return (
    <div
      className={`inline-flex flex-col rounded-sm px-3 py-1.5 text-hitam ${
        baru ? "bg-kuning" : "border-[1.5px] border-hitam bg-white"
      }`}
    >
      <span className="font-judul text-[28px] font-bold leading-tight">{formatRupiah(harga)}</span>
      <span className="text-xs">
        {baru ? (
          hargaLama !== undefined && (
            <>
              tadinya <s>{formatRupiah(hargaLama)}</s>
            </>
          )
        ) : (
          "harga tetap"
        )}
      </span>
    </div>
  );
}
