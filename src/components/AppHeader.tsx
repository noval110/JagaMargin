"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Logo } from "./Logo";

interface AppHeaderProps {
  namaToko: string;
  aksiKeluar: () => Promise<void>;
}

const MENU = [
  { href: "/ringkasan", teks: "Ringkasan" },
  { href: "/produk", teks: "Produk" },
  { href: "/pengumuman", teks: "Pengumuman" },
  { href: "/usulan", teks: "Usulan" },
  { href: "/toko", teks: "Toko" },
];

export function AppHeader({ namaToko, aksiKeluar }: AppHeaderProps) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  // Di HP menu bisa digeser; menu aktif di ujung kanan (Usulan, Toko) jangan sampai terpotong.
  useEffect(() => {
    const nav = navRef.current;
    const aktif = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !aktif || nav.scrollWidth <= nav.clientWidth) return;
    const kiri = aktif.offsetLeft - nav.offsetLeft;
    if (kiri < nav.scrollLeft || kiri + aktif.offsetWidth > nav.scrollLeft + nav.clientWidth) {
      nav.scrollLeft = kiri - (nav.clientWidth - aktif.offsetWidth) / 2;
    }
  }, [pathname]);

  return (
    <header className="border-b border-garis bg-white">
      <div className="mx-auto box-content flex max-w-[1180px] flex-wrap items-center gap-x-8 px-5 sm:px-12">
        <div className="flex h-16 items-center">
          <Logo href="/ringkasan" />
        </div>
        <nav
          ref={navRef}
          aria-label="Menu utama"
          className="order-last -mx-5 w-[calc(100%+2.5rem)] overflow-x-auto px-5 pb-2 sm:order-none sm:mx-0 sm:w-auto sm:flex-1 sm:px-0 sm:pb-0"
        >
          <ul className="flex gap-1">
            {MENU.map(({ href, teks }) => {
              const aktif = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={href} className="shrink-0">
                  <Link
                    href={href}
                    aria-current={aktif ? "page" : undefined}
                    className={`flex min-h-11 items-center rounded-sm px-3 text-[15px] font-semibold ${
                      aktif ? "bg-kuning text-hitam" : "text-hitam hover:bg-latar"
                    }`}
                  >
                    {teks}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-4 text-[15px]">
          <span className="truncate font-semibold text-hitam">{namaToko}</span>
          <form action={aksiKeluar}>
            <button
              type="submit"
              className="min-h-11 rounded-sm px-1 text-redup underline underline-offset-4 hover:text-hitam"
            >
              Keluar
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
