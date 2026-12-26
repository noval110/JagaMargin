"use client";

import { useActionState, useRef, useState } from "react";
import { aksiSimpanPeriksa, type StatePeriksa } from "@/app/_aksi/pengumuman";
import { Input, KotakPesan, TombolLink, Tombol, useFokusKolomSalah } from "@/components";
import { jedaPemberitahuan } from "@/domain/jeda";
import { KolomBacaan } from "./KolomBacaan";

type NamaKolom =
  | "marketplace"
  | "kategori"
  | "persenLama"
  | "persenBaru"
  | "tglDiumumkan"
  | "tglBerlaku"
  | "biayaTetap"
  | "batasMaksimal";
export type NilaiAwal = Record<NamaKolom, string>;

const KOLOM_TEKS: { nama: Exclude<NamaKolom, "tglDiumumkan" | "tglBerlaku">; label: string; mode?: "decimal" | "numeric" }[] =
  [
    { nama: "marketplace", label: "Marketplace" },
    { nama: "kategori", label: "Kategori" },
    { nama: "persenLama", label: "Potongan lama", mode: "decimal" },
    { nama: "persenBaru", label: "Potongan baru", mode: "decimal" },
  ];

const KOLOM_RUPIAH = [
  { nama: "biayaTetap", label: "Biaya proses" },
  { nama: "batasMaksimal", label: "Batas maksimal" },
] as const;

const POLA_TANGGAL = /^\d{4}-\d{2}-\d{2}$/;

function KotakJeda({ diumumkan, berlaku }: { diumumkan: string; berlaku: string }) {
  if (!POLA_TANGGAL.test(diumumkan) || !POLA_TANGGAL.test(berlaku)) return null;
  const { hari, memenuhiTigaBulan } = jedaPemberitahuan(diumumkan, berlaku);
  if (!Number.isFinite(hari)) return null;
  return (
    <p
      className={`flex items-start gap-3 rounded-sm border-l-4 px-4 py-3.5 text-sm leading-normal ${
        memenuhiTigaBulan ? "border-birutua bg-birumuda text-birutua" : "border-merahtua bg-merahmuda text-merahtua"
      }`}
    >
      <span
        aria-hidden="true"
        className="-mt-1 shrink-0 font-judul text-[30px] font-bold leading-none tabular-nums"
      >
        {hari}
      </span>
      <span className="font-medium">
        {memenuhiTigaBulan
          ? `Jeda pemberitahuan ${hari} hari, sudah memenuhi batas tiga bulan.`
          : `Jeda pemberitahuan ${hari} hari, kurang dari tiga bulan.`}
      </span>
    </p>
  );
}

export function FormPeriksa({ pengumumanId, awal }: { pengumumanId: number; awal: NilaiAwal }) {
  const [state, aksi, memproses] = useActionState<StatePeriksa, FormData>(
    aksiSimpanPeriksa.bind(null, pengumumanId),
    {},
  );
  const [tglDiumumkan, setTglDiumumkan] = useState(awal.tglDiumumkan);
  const [tglBerlaku, setTglBerlaku] = useState(awal.tglBerlaku);

  const nilai = (f: NamaKolom) => state.nilai?.[f] ?? awal[f];
  const galat = (f: NamaKolom) => state.errorKolom?.[f];
  const formRef = useRef<HTMLFormElement>(null);
  useFokusKolomSalah(formRef, state);

  return (
    <form
      ref={formRef}
      action={aksi}
      className="min-w-0 overflow-hidden rounded-md border-[1.5px] border-hitam bg-white"
      noValidate
    >
      <h2 className="border-b border-garis px-5 py-4 font-judul text-[26px] font-bold leading-tight sm:px-6">
        Hasil bacaan AI
      </h2>
      <div className="flex flex-col gap-5 px-5 py-5 sm:px-6 sm:py-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {KOLOM_TEKS.map((k) => (
            <KolomBacaan key={k.nama} label={k.label} htmlFor={k.nama} error={galat(k.nama)}>
              <Input
                id={k.nama}
                name={k.nama}
                defaultValue={nilai(k.nama)}
                inputMode={k.mode}
                placeholder="Tidak disebutkan"
                salah={!!galat(k.nama)}
              />
            </KolomBacaan>
          ))}
          <KolomBacaan label="Tanggal diumumkan" htmlFor="tglDiumumkan" error={galat("tglDiumumkan")}>
            <Input
              id="tglDiumumkan"
              name="tglDiumumkan"
              type="date"
              value={tglDiumumkan}
              onChange={(e) => setTglDiumumkan(e.target.value)}
              salah={!!galat("tglDiumumkan")}
            />
          </KolomBacaan>
          <KolomBacaan label="Tanggal berlaku" htmlFor="tglBerlaku" error={galat("tglBerlaku")}>
            <Input
              id="tglBerlaku"
              name="tglBerlaku"
              type="date"
              value={tglBerlaku}
              onChange={(e) => setTglBerlaku(e.target.value)}
              salah={!!galat("tglBerlaku")}
            />
          </KolomBacaan>
          {KOLOM_RUPIAH.map((k) => (
            <KolomBacaan key={k.nama} label={k.label} htmlFor={k.nama} error={galat(k.nama)}>
              <Input
                id={k.nama}
                name={k.nama}
                defaultValue={nilai(k.nama)}
                inputMode="numeric"
                placeholder="Tidak disebutkan"
                salah={!!galat(k.nama)}
              />
            </KolomBacaan>
          ))}
        </div>

        <div aria-live="polite" className="flex flex-col gap-5 empty:hidden">
          <KotakJeda diumumkan={tglDiumumkan} berlaku={tglBerlaku} />

          {!tglBerlaku && (
            <p className="rounded-sm border-l-4 border-kuning bg-[#FFF4C2] px-4 py-3.5 text-sm font-medium leading-normal text-hitam">
              Tanggal berlaku tidak ditemukan di pengumuman. AI tidak menebak. Isi tanggalnya sendiri.
            </p>
          )}
        </div>

        {state.error && <KotakPesan jenis="error">{state.error}</KotakPesan>}

      </div>

      <div className="flex flex-col gap-3 border-t border-garis bg-latarkaki px-5 py-4 sm:flex-row sm:px-6">
        <Tombol type="submit" sedangMemproses={memproses} teksMemproses="Menyimpan…">
          Sudah benar, hitung dampaknya
        </Tombol>
        <TombolLink href="/pengumuman" varian="sekunder">
          Kembali
        </TombolLink>
      </div>
    </form>
  );
}
