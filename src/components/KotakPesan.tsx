import type { ReactNode } from "react";

interface KotakPesanProps {
  jenis: "info" | "peringatan" | "error" | "kuning";
  judul?: ReactNode;
  children?: ReactNode;
  aksi?: ReactNode;
}

const WARNA = {
  info: "bg-birumuda text-birutua",
  peringatan: "bg-merahmuda text-merahtua",
  error: "bg-merahmuda text-merahtua",
  kuning: "bg-kuning text-hitam",
} as const;

export function KotakPesan({ jenis, judul, children, aksi }: KotakPesanProps) {
  return (
    <div
      role={jenis === "error" ? "alert" : undefined}
      className={`flex flex-col gap-3 rounded-sm px-4 py-3.5 leading-normal sm:flex-row sm:items-center sm:justify-between ${WARNA[jenis]}`}
    >
      <div className="text-sm">
        {judul && <p className="font-semibold">{judul}</p>}
        {children && <div className={judul ? "mt-0.5" : ""}>{children}</div>}
      </div>
      {aksi && <div className="shrink-0">{aksi}</div>}
    </div>
  );
}
