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
        />
        <div className="mb-6">
          <LegendaBatang />
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <section aria-label="Daftar usulan" className="flex flex-col gap-4">
            {data.kartu.map((k) => (
              <KartuPutusan key={k.usulan.id} kartu={k} />
            ))}
            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-redup" aria-live="polite">
                {data.jumlahDiputuskan} dari {data.total} usulan sudah diputuskan
              </p>
              <TombolLink href="/toko" varian="sekunder">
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
