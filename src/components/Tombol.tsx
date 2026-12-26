import type { ButtonHTMLAttributes } from "react";

export type VarianTombol = "utama" | "sekunder" | "kuning" | "bahaya" | "garis-putus";

const VARIAN: Record<VarianTombol, string> = {
  utama: "bg-hitam text-white hover:bg-[#2E313A]",
  sekunder: "border-[1.5px] border-hitam bg-white text-hitam hover:bg-latar",
  kuning: "bg-kuning text-hitam hover:bg-[#F2C200]",
  bahaya: "bg-merahtua text-white hover:bg-[#5E1707]",
  "garis-putus": "border-[1.5px] border-dashed border-hitam bg-white text-hitam hover:bg-latar",
};

export function kelasTombol(varian: VarianTombol = "utama", penuh = false): string {
  return (
    "inline-flex min-h-12 items-center justify-center gap-2 rounded-sm px-5 py-2 text-[15px] font-semibold " +
    "transition-colors disabled:cursor-not-allowed disabled:opacity-60 " +
    `${VARIAN[varian]} ${penuh ? "w-full" : ""}`
  );
}

interface TombolProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  varian?: VarianTombol;
  penuh?: boolean;
  sedangMemproses?: boolean;
  /** Teks pengganti selama memproses, misalnya "Membaca…". */
  teksMemproses?: string;
}

export function Tombol({
  varian = "utama",
  penuh = false,
  sedangMemproses = false,
  teksMemproses,
  disabled,
  className = "",
  children,
  ...sisa
}: TombolProps) {
  return (
    <button
      {...sisa}
      disabled={disabled || sedangMemproses}
      aria-busy={sedangMemproses || undefined}
      className={`${kelasTombol(varian, penuh)} ${className}`}
    >
      {sedangMemproses && teksMemproses ? teksMemproses : children}
    </button>
  );
}
