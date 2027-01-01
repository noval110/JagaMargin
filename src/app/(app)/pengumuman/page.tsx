import type { Metadata } from "next";
import Link from "next/link";
import { JudulHalaman, Wadah } from "@/components";
import { butuhSesi } from "@/server/auth";
import { listPengumuman, type NadaStatus } from "@/server/services/pengumuman";
import { FormTempel } from "./FormTempel";

export const metadata: Metadata = { title: "Pengumuman — JagaMargin" };

const WARNA_NADA: Record<NadaStatus, string> = {
  merah: "text-merah font-semibold",
  biasa: "text-hitam font-medium",
  redup: "text-redup",
};

const TITIK_NADA: Record<NadaStatus, string> = {
  merah: "bg-merah",
  biasa: "bg-hitam",
  redup: "border-[1.5px] border-abu",
};

export default async function HalamanPengumuman() {
  const sesi = await butuhSesi();
  const daftar = await listPengumuman(sesi.tokoId);

  return (
    <Wadah>
      <div className="py-8 sm:py-12">
        <JudulHalaman
          judul="Ada pengumuman biaya baru?"
          subjudul="Tempel teksnya di sini. AI akan mencari tarif, kategori, dan tanggal berlakunya."
        />
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8">
          <FormTempel />

          <section
            aria-labelledby="judul-pernah-dibaca"
            className="min-w-0 rounded-md border border-garis bg-white px-5 pt-5 pb-2 sm:px-6"
          >
            <h2
              id="judul-pernah-dibaca"
              className="border-b-[3px] border-hitam pb-2.5 font-judul text-[26px] font-bold leading-tight"
            >
              Pernah dibaca
            </h2>
            {daftar.length === 0 ? (
              <p className="py-5 text-sm text-redup">Belum ada pengumuman yang dibaca.</p>
            ) : (
              <ul className="divide-y divide-garis">
                {daftar.map((p) => (
                  <li key={p.id} className="py-4">
                    <Link
                      href={p.href}
                      className="-my-2.5 inline-flex min-h-11 items-center font-judul text-[21px] font-bold leading-tight text-hitam underline decoration-[1.5px] underline-offset-4 hover:decoration-kuning"
                    >
                      {p.judul}
                    </Link>
                    <p className="mt-1.5 font-mono text-[11.5px] font-medium tracking-[0.06em] text-redup uppercase">
                      {p.keterangan}
                    </p>
                    <p className={`mt-2 flex items-center gap-2 text-sm ${WARNA_NADA[p.nada]}`}>
                      <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${TITIK_NADA[p.nada]}`} />
                      {p.label}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </Wadah>
  );
}
