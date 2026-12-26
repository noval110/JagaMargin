import type { ButirLangkah } from "@/server/services/usulan";

export function PanelLangkah({ langkah }: { langkah: ButirLangkah[] }) {
  return (
    <aside data-gelap className="rounded-md bg-hitam p-6 text-white sm:p-7 lg:sticky lg:top-6">
      <h2 className="font-judul text-[26px] font-bold leading-tight">Langkah kerja AI</h2>
      <ol className="mt-5">
        {langkah.map((l, i) => {
          const terakhir = i === langkah.length - 1;
          return (
            <li key={l.fungsi} className="relative flex gap-3 pb-4 last:pb-0">
              {!terakhir && (
                <span className="absolute top-6 bottom-0 left-[11px] w-px bg-white/20" aria-hidden="true" />
              )}
              <span
                className={`relative flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  l.selesai ? "bg-kuning text-hitam" : "border-2 border-kuning bg-hitam text-kuning"
                }`}
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <div className="min-w-0 pt-0.5">
                <p className="text-[15px] leading-snug">
                  {l.teks}
                  {!l.selesai && <span className="sr-only"> (belum selesai)</span>}
                </p>
                <p className="mt-0.5 font-mono text-xs break-all text-pucat/80">{l.fungsi}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-6 rounded-sm bg-kuning px-4 py-3.5 text-sm font-semibold leading-normal text-hitam">
        AI berhenti di sini dan menunggu keputusanmu.
      </p>
    </aside>
  );
}
