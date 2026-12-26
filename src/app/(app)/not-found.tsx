import { TombolLink, Wadah } from "@/components";

export default function TidakDitemukanAplikasi() {
  return (
    <Wadah>
      <div className="flex flex-col items-start gap-4 py-12 sm:py-16">
        <h1 className="font-judul text-[36px] font-bold leading-tight text-hitam sm:text-[44px]">
          Halaman tidak ditemukan.
        </h1>
        <p className="text-redup">Data yang kamu cari tidak ada atau bukan milik tokomu.</p>
        <TombolLink href="/ringkasan">Kembali ke ringkasan</TombolLink>
      </div>
    </Wadah>
  );
}
