import Link from "next/link";

interface LogoProps {
  ukuran?: "normal" | "besar";
  href?: string;
}

export function Logo({ ukuran = "normal", href }: LogoProps) {
  const besar = ukuran === "besar";
  const isi = (
    <span className="inline-flex items-center gap-2 text-hitam">
      <svg
        viewBox="0 0 24 24"
        className={besar ? "size-8" : "size-6"}
        aria-hidden="true"
        focusable="false"
      >
        <path d="M2 2h14l6 6v14H2z" fill="#17191F" />
        <path d="M6 16h8" stroke="#FFD21F" strokeWidth="3" strokeLinecap="square" />
      </svg>
      <span
        className={`font-judul font-bold leading-none tracking-tight ${besar ? "text-[34px]" : "text-[26px]"}`}
      >
        JagaMargin
      </span>
    </span>
  );

  if (!href) return isi;
  return (
    <Link href={href} className="inline-flex min-h-11 items-center rounded-sm">
      {isi}
    </Link>
  );
}
