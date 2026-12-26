import type { ReactNode } from "react";

interface JudulHalamanProps {
  judul: ReactNode;
  subjudul?: ReactNode;
  aksi?: ReactNode;
}

export function JudulHalaman({ judul, subjudul, aksi }: JudulHalamanProps) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        <h1 className="font-judul text-[36px] font-bold leading-[1.05] text-hitam sm:text-[44px]">
          {judul}
        </h1>
        {subjudul && <p className="mt-2 text-redup">{subjudul}</p>}
      </div>
      {aksi && <div className="shrink-0">{aksi}</div>}
    </div>
  );
}
