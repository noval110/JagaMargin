const ISI = [
  { kelas: "bg-kuning", teks: "Potongan marketplace" },
  { kelas: "bg-abu", teks: "Biaya proses" },
  { kelas: "bg-biru", teks: "Untung" },
  { kelas: "pola-rugi", teks: "Rugi" },
];

export function LegendaBatang() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-redup">
      {ISI.map(({ kelas, teks }) => (
        <li key={teks} className="flex items-center gap-2">
          <span className={`size-3.5 shrink-0 rounded-[2px] ${kelas}`} aria-hidden="true" />
          {teks}
        </li>
      ))}
    </ul>
  );
}
