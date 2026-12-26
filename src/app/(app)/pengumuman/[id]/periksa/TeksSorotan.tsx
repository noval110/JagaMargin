import type { Sorotan } from "@/domain/types";

type Rentang = [number, number];

/** Rapikan sorotan: potong ke batas teks, buang yang kosong/tidak sah, gabungkan yang tumpang tindih. */
function gabungRentang(sorotan: Sorotan[], panjang: number): Rentang[] {
  const rapi = sorotan
    .filter((s) => Number.isFinite(s.mulai) && Number.isFinite(s.selesai))
    .map((s): Rentang => [Math.max(0, Math.floor(s.mulai)), Math.min(panjang, Math.ceil(s.selesai))])
    .filter(([a, b]) => b > a)
    .sort((x, y) => x[0] - y[0]);
  const hasil: Rentang[] = [];
  for (const r of rapi) {
    const akhir = hasil[hasil.length - 1];
    if (akhir && r[0] <= akhir[1]) akhir[1] = Math.max(akhir[1], r[1]);
    else hasil.push([r[0], r[1]]);
  }
  return hasil;
}

/** Rentang paragraf: dipisah dua baris baru atau lebih. */
function rentangParagraf(isi: string): Rentang[] {
  const hasil: Rentang[] = [];
  const pemisah = /\n[ \t]*\n\s*/g;
  let mulai = 0;
  for (const m of isi.matchAll(pemisah)) {
    hasil.push([mulai, m.index]);
    mulai = m.index + m[0].length;
  }
  hasil.push([mulai, isi.length]);
  return hasil.filter(([a, b]) => isi.slice(a, b).trim() !== "");
}

export function TeksSorotan({ isi, sorotan }: { isi: string; sorotan: Sorotan[] }) {
  const tanda = gabungRentang(sorotan, isi.length);
  return (
    <div className="flex flex-col gap-4 text-[16px] leading-[1.75] whitespace-pre-line text-hitam">
      {rentangParagraf(isi).map(([a, b]) => {
        const bagian: React.ReactNode[] = [];
        let pos = a;
        for (const [ma, mb] of tanda) {
          const s = Math.max(ma, a);
          const e = Math.min(mb, b);
          if (e <= s) continue;
          if (s > pos) bagian.push(isi.slice(pos, s));
          bagian.push(
            <mark
              key={s}
              className="rounded-[3px] bg-kuning px-1 py-px font-semibold text-hitam [box-decoration-break:clone]"
            >
              {isi.slice(s, e)}
            </mark>,
          );
          pos = e;
        }
        if (pos < b) bagian.push(isi.slice(pos, b));
        return <p key={a}>{bagian}</p>;
      })}
    </div>
  );
}
