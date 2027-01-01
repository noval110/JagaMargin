import { Logo, TombolLink, Wadah } from "@/components";

export default function TidakDitemukan() {
  return (
    <div className="flex min-h-screen flex-col bg-latar">
      <header data-gelap className="bg-hitam">
        <Wadah>
          <div className="flex h-16 items-center">
            <Logo href="/" gelap />
          </div>
        </Wadah>
      </header>
      <main className="flex-1">
        <Wadah>
          <div className="py-8 sm:py-14">
            <section className="relative overflow-hidden rounded-md bg-kuning p-6 text-hitam sm:p-12">
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                focusable="false"
                className="pointer-events-none absolute -bottom-20 -right-16 hidden size-[340px] text-[#F5C400] sm:block"
              >
                <path d="M2 2h14l6 6v14H2z" fill="currentColor" />
              </svg>
              <div className="relative flex flex-col items-start gap-4">
                <h1 className="font-judul text-[40px] font-bold leading-[0.98] tracking-tight sm:text-[64px]">
                  Halaman tidak ditemukan.
                </h1>
                <p className="text-[16px] sm:text-[17px]">Alamat ini tidak ada di JagaMargin.</p>
                <div className="mt-2 flex flex-wrap gap-3">
                  <TombolLink href="/">Ke beranda</TombolLink>
                  <TombolLink href="/ringkasan" varian="sekunder">
                    Ke ringkasan
                  </TombolLink>
                </div>
              </div>
            </section>
          </div>
        </Wadah>
      </main>
    </div>
  );
}
