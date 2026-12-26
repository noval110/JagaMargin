import type { Metadata } from "next";
import Link from "next/link";
import { JudulHalaman, Wadah } from "@/components";
import { butuhSesi } from "@/server/auth";
import { listPengumuman, type NadaStatus } from "@/server/services/pengumuman";
import { FormTempel } from "./FormTempel";

export const metadata: Metadata = { title: "Pengumuman — JagaMargin" };

const WARNA_NADA: Record<NadaStatus, string> = {
  merah: "text-merah font-semibold",
  biasa: "text-hitam",
  redup: "text-redup",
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
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
          <FormTempel />

          <section aria-labelledby="judul-pernah-dibaca">
            <h2
              id="judul-pernah-dibaca"
              className="border-b-[3px] border-hitam pb-2 font-judul text-2xl font-bold"
            >
              Pernah dibaca
            </h2>
            {daftar.length === 0 ? (
              <p className="py-4 text-sm text-redup">Belum ada pengumuman yang dibaca.</p>
            ) : (
              <ul className="divide-y divide-garis">
                {daftar.map((p) => (
                  <li key={p.id} className="py-4">
                    <Link
                      href={p.href}
                      className="-my-2.5 inline-flex min-h-11 items-center font-semibold text-hitam underline underline-offset-2 hover:no-underline"
                    >
                      {p.judul}
                    </Link>
                    <p className="mt-1 text-sm text-redup">{p.keterangan}</p>
                    <p className={`mt-1 text-sm ${WARNA_NADA[p.nada]}`}>{p.label}</p>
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
