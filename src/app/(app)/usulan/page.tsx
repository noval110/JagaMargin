import type { Metadata } from "next";
import { JudulHalaman, LegendaBatang, TombolLink, Wadah } from "@/components";
import { butuhSesi } from "@/server/auth";
import { getUsulan } from "@/server/services/usulan";
import { KartuPutusan } from "./KartuPutusan";
import { PanelLangkah } from "./PanelLangkah";

export const metadata: Metadata = { title: "Usulan — JagaMargin" };

export default async function HalamanUsulan() {
  const sesi = await butuhSesi();
  const data = await getUsulan(sesi.tokoId);

  if (data.total === 0) {
    return (
      <Wadah>
        <div className="py-10 sm:py-12">
          <JudulHalaman
            judul="Belum ada usulan"
            subjudul="Tempel pengumuman biaya, lalu AI akan menyiapkan usulan di sini."
          />
          <TombolLink href="/pengumuman">Tempel pengumuman</TombolLink>
        </div>
      </Wadah>
    );
  }

  const judul =
    data.jumlahMenunggu > 0
      ? `${data.jumlahMenunggu} usulan untuk kamu putuskan`
      : "Semua usulan sudah diputuskan";

  return (
    <Wadah>
      <div className="py-10 sm:py-12">
        <JudulHalaman
          judul={judul}
          subjudul="Harga di toko tidak berubah sebelum kamu menyetujuinya. Angka harga baru boleh kamu ganti."
          aksi={<Progres diputuskan={data.jumlahDiputuskan} total={data.total} />}
        />
        <div className="mb-6">
          <LegendaBatang />
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section aria-label="Daftar usulan" className="flex flex-col gap-4">
            {data.kartu.map((k) => (
              <KartuPutusan key={k.usulan.id} kartu={k} />
            ))}
            <div className="mt-2 flex sm:justify-end">
              <TombolLink href="/toko" varian="sekunder" className="w-full sm:w-auto">
                Lihat hasilnya di toko
              </TombolLink>
            </div>
          </section>

          {data.ringkasanLangkah.length > 0 && <PanelLangkah langkah={data.ringkasanLangkah} />}
        </div>
      </div>
    </Wadah>
  );
}

function Progres({ diputuskan, total }: { diputuskan: number; total: number }) {
  const persen = total > 0 ? (diputuskan / total) * 100 : 0;
  return (
    <div className="flex w-full flex-col gap-2 sm:w-[300px]">
      <p className="text-sm font-semibold text-hitam" aria-live="polite">
        {diputuskan} dari {total} usulan sudah diputuskan
      </p>
      <div className="h-2 overflow-hidden rounded-full bg-garis" aria-hidden="true">
        <div className="h-full bg-hitam transition-[width]" style={{ width: `${persen}%` }} />
      </div>
    </div>
  );
}
