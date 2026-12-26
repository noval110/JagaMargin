import { TombolLink, Wadah } from "@/components";

export default function TidakDitemukanAplikasi() {
  return (
    <Wadah>
      <div className="py-8 sm:py-10">
        <section className="flex flex-col gap-6 rounded-md bg-kuning p-6 text-hitam sm:flex-row sm:items-end sm:justify-between sm:p-10">
          <div className="max-w-2xl">
            <h1 className="font-judul text-[40px] font-bold leading-[0.98] tracking-tight sm:text-[60px]">
              Halaman tidak ditemukan.
            </h1>
            <p className="mt-4 text-[16px] leading-normal sm:text-[17px]">
              Data yang kamu cari tidak ada atau bukan milik tokomu.
            </p>
          </div>
          <TombolLink href="/ringkasan" className="shrink-0">
            Kembali ke ringkasan
          </TombolLink>
        </section>
      </div>
    </Wadah>
  );
}
