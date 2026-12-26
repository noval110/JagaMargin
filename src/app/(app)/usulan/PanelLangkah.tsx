import type { ButirLangkah } from "@/server/services/usulan";

export function PanelLangkah({ langkah }: { langkah: ButirLangkah[] }) {
  return (
    <aside data-gelap className="rounded-md bg-hitam p-6 text-white lg:sticky lg:top-6">
      <h2 className="font-judul text-[26px] font-bold leading-tight">Langkah kerja AI</h2>
      <ol className="mt-5">
        {langkah.map((l, i) => {
          const terakhir = i === langkah.length - 1;
          return (
            <li key={l.fungsi} className="relative flex gap-3 pb-5 last:pb-0">
              {!terakhir && (
                <span className="absolute top-4 bottom-0 left-[7px] w-px bg-white/25" aria-hidden="true" />
              )}
              <span
                className={`relative mt-1 size-[15px] shrink-0 rounded-[2px] ${
                  l.selesai ? "bg-kuning" : "border-2 border-kuning bg-hitam"
                }`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[15px] leading-snug">
                  {l.teks}
                  {!l.selesai && <span className="sr-only"> (belum selesai)</span>}
                </p>
                <p className="mt-0.5 font-mono text-xs break-all text-abu">{l.fungsi}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-6 rounded-sm bg-kuning px-4 py-3 text-sm font-semibold text-hitam">
        AI berhenti di sini dan menunggu keputusanmu.
      </p>
    </aside>
  );
}
