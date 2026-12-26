"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { formatAngka } from "@/domain/format";
import { Logo } from "./Logo";

interface AppHeaderProps {
  namaToko: string;
  aksiKeluar: () => Promise<void>;
  /** Jumlah usulan yang menunggu keputusan; badge di menu Usulan disembunyikan kalau 0. */
  jumlahMenunggu?: number;
}

const MENU = [
  { href: "/ringkasan", teks: "Ringkasan" },
  { href: "/produk", teks: "Produk" },
  { href: "/pengumuman", teks: "Pengumuman" },
  { href: "/usulan", teks: "Usulan" },
  { href: "/toko", teks: "Toko" },
];

export function AppHeader({ namaToko, aksiKeluar, jumlahMenunggu = 0 }: AppHeaderProps) {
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
    <header data-gelap className="bg-hitam text-white">
      <div className="mx-auto box-content flex max-w-[1180px] flex-wrap items-center gap-x-8 px-5 sm:px-12">
        <div className="flex h-16 items-center">
          <Logo href="/ringkasan" gelap />
        </div>
        <nav
          ref={navRef}
          aria-label="Menu utama"
          className="order-last -mx-5 w-[calc(100%+2.5rem)] overflow-x-auto px-5 pb-2 sm:order-none sm:mx-0 sm:w-auto sm:flex-1 sm:px-0 sm:pb-0"
        >
          <ul className="flex gap-1">
            {MENU.map(({ href, teks }) => {
              const aktif = pathname === href || pathname.startsWith(`${href}/`);
              const badge = href === "/usulan" && jumlahMenunggu > 0;
              return (
                <li key={href} className="shrink-0">
                  <Link
                    href={href}
                    aria-current={aktif ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-2 rounded-sm px-3.5 text-[15px] font-semibold transition-colors ${
                      aktif ? "bg-kuning text-hitam" : "text-pucat hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {teks}
                    {badge && (
                      <>
                        <span
                          aria-hidden="true"
                          className={`min-w-5 rounded-full px-1.5 text-center text-xs leading-5 font-bold ${
                            aktif ? "bg-hitam text-kuning" : "bg-kuning text-hitam"
                          }`}
                        >
                          {formatAngka(jumlahMenunggu)}
                        </span>
                        <span className="sr-only">, {formatAngka(jumlahMenunggu)} usulan menunggu</span>
                      </>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-4 text-[15px]">
          <span className="truncate font-semibold text-white">{namaToko}</span>
          <form action={aksiKeluar}>
            <button
              type="submit"
              className="min-h-11 rounded-sm px-1 text-pucat underline underline-offset-4 hover:text-white"
            >
              Keluar
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
