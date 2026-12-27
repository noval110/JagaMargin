import Image from "next/image";

interface IkonProdukProps {
  gambar: string | null;
  nama: string;
  ukuran?: "kecil" | "sedang" | "besar";
}

const KOTAK = {
  kecil: "size-[52px] rounded-sm",
  sedang: "size-[72px] rounded-sm",
  besar: "w-full aspect-[4/3] rounded-md",
} as const;

const SIZES = {
  kecil: "52px",
  sedang: "72px",
  besar: "(max-width: 640px) 50vw, 240px",
} as const;

const HURUF = {
  kecil: "text-[24px]",
  sedang: "text-[32px]",
  besar: "text-[56px]",
} as const;

// Hanya kunci yang fotonya ada di public/produk; kunci lain jatuh ke huruf awal
// supaya tidak muncul gambar rusak.
const FOTO = new Set([
  "celana", "kauskaki", "kaos", "kemeja", "topi",
  "botol", "kotakmakan", "lap", "gantungan", "keset",
  "sabun", "pelembap", "sisir", "kapas",
  "buku", "pulpen", "stabilo", "penggaris", "map",
]);

export function IkonProduk({ gambar, nama, ukuran = "kecil" }: IkonProdukProps) {
  const adaFoto = gambar !== null && FOTO.has(gambar);
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-abumuda ${KOTAK[ukuran]}`}
      aria-hidden="true"
    >
      {adaFoto ? (
        <Image src={`/produk/${gambar}.jpg`} alt="" fill sizes={SIZES[ukuran]} className="object-cover" />
      ) : (
        <span className={`font-judul font-bold text-hitam ${HURUF[ukuran]}`}>
          {nama.trim().charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}
