import { useId, type ReactNode } from "react";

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

const GAMBAR = {
  kecil: "size-[42px]",
  sedang: "size-[58px]",
  besar: "h-[78%] w-auto",
} as const;

const HURUF = {
  kecil: "text-[24px]",
  sedang: "text-[32px]",
  besar: "text-[56px]",
} as const;

function Celana() {
  return (
    <>
      <path d="M19 10h26l4 46H38l-6-30-6 30H15z" fill="#8B7355" />
      <path d="M19 10h26v5H19z" fill="#6E5A42" />
      <path d="M32 15v8" stroke="#6E5A42" strokeWidth="1.5" />
    </>
  );
}

function KausKaki() {
  const kaki = "M0 0h9v20c0 2 1 3 3 3h3a4.5 4.5 0 0 1 0 9H7a7 7 0 0 1-7-7z";
  return (
    <>
      <path d={kaki} transform="translate(6 14)" fill="#17191F" />
      <path d={kaki} transform="translate(24 10)" fill="#6B7A99" />
      <path d={kaki} transform="translate(42 14)" fill="#1F4FD0" />
    </>
  );
}

function Kaos() {
  return (
    <path
      d="M23 12 11 18l4 10 6-3v27h22V25l6 3 4-10-12-6c-2 4-5 6-9 6s-7-2-9-6z"
      fill="#FFFFFF"
      stroke="#A9AFBA"
      strokeWidth="2"
      strokeLinejoin="round"
    />
  );
}

function Kemeja() {
  const id = useId();
  return (
    <>
      <defs>
        <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill="#B3261E" />
          <rect width="8" height="3" fill="#7F1A14" opacity="0.7" />
          <rect width="3" height="8" fill="#7F1A14" opacity="0.7" />
        </pattern>
      </defs>
      <path
        d="M23 10 12 15 7 44l7 2 5-20v28h26V26l5 20 7-2-5-29-11-5-9 7z"
        fill={`url(#${id})`}
      />
      <path d="M23 10l9 7 9-7-4 8-5-1-5 1z" fill="#5C130E" />
      <path d="M32 17v37" stroke="#5C130E" strokeWidth="1.5" />
    </>
  );
}

function Topi() {
  return (
    <>
      <path d="M12 40a18 18 0 0 1 36 0z" fill="#3F7A5C" />
      <path d="M30 38h24a4 4 0 0 1 0 8H30z" fill="#2E5C45" />
      <circle cx="30" cy="21" r="2.5" fill="#2E5C45" />
      <path d="M30 22v18" stroke="#2E5C45" strokeWidth="1.5" />
    </>
  );
}

function Botol() {
  return (
    <>
      <rect x="27" y="6" width="10" height="6" rx="1" fill="#0F5F5C" />
      <path d="M28 12h8v6l5 5v31a3 3 0 0 1-3 3H26a3 3 0 0 1-3-3V23l5-5z" fill="#1E8C8A" />
      <rect x="23" y="30" width="18" height="12" fill="#BDE3E1" />
    </>
  );
}

function Sabun() {
  return (
    <>
      <rect x="10" y="24" width="44" height="26" rx="8" fill="#E879A0" />
      <rect x="16" y="30" width="32" height="14" rx="5" fill="#F3A8C2" />
      <circle cx="20" cy="16" r="4" fill="none" stroke="#E879A0" strokeWidth="2" />
      <circle cx="31" cy="11" r="3" fill="none" stroke="#E879A0" strokeWidth="2" />
      <circle cx="42" cy="17" r="2.5" fill="none" stroke="#E879A0" strokeWidth="2" />
    </>
  );
}

function Buku() {
  return (
    <>
      <rect x="16" y="8" width="34" height="48" rx="2" fill="#2F5FD0" />
      <rect x="25" y="18" width="18" height="9" fill="#FFFFFF" />
      {[14, 22, 30, 38, 46].map((y) => (
        <rect key={y} x="12" y={y} width="8" height="3" rx="1.5" fill="#17191F" />
      ))}
    </>
  );
}

const IKON: Record<string, () => ReactNode> = {
  celana: Celana,
  kauskaki: KausKaki,
  kaos: Kaos,
  kemeja: Kemeja,
  topi: Topi,
  botol: Botol,
  sabun: Sabun,
  buku: Buku,
};

export function IkonProduk({ gambar, nama, ukuran = "kecil" }: IkonProdukProps) {
  const Gambar = gambar ? IKON[gambar] : undefined;
  return (
    <span
      className={`flex shrink-0 items-center justify-center bg-abumuda ${KOTAK[ukuran]}`}
      aria-hidden="true"
    >
      {Gambar ? (
        <svg viewBox="0 0 64 64" className={GAMBAR[ukuran]} focusable="false">
          <Gambar />
        </svg>
      ) : (
        <span className={`font-judul font-bold text-hitam ${HURUF[ukuran]}`}>
          {nama.trim().charAt(0).toUpperCase()}
        </span>
      )}
    </span>
  );
}
