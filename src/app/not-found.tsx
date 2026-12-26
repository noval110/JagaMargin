import { Logo, TombolLink, Wadah } from "@/components";

export default function TidakDitemukan() {
  return (
    <main className="min-h-screen bg-latar">
      <Wadah>
        <div className="flex flex-col items-start gap-4 py-12 sm:py-16">
          <Logo />
          <h1 className="mt-6 font-judul text-[36px] font-bold leading-tight text-hitam sm:text-[44px]">
            Halaman tidak ditemukan.
          </h1>
          <p className="text-redup">Alamat ini tidak ada di JagaMargin.</p>
          <div className="flex flex-wrap gap-3">
            <TombolLink href="/">Ke beranda</TombolLink>
            <TombolLink href="/ringkasan" varian="sekunder">
              Ke ringkasan
            </TombolLink>
          </div>
        </div>
      </Wadah>
    </main>
  );
}
