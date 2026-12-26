"use client";

import { useActionState, useRef, useState } from "react";
import { aksiSimpanPeriksa, type StatePeriksa } from "@/app/_aksi/pengumuman";
import { Field, Input, KotakPesan, TombolLink, Tombol, useFokusKolomSalah } from "@/components";
import { jedaPemberitahuan } from "@/domain/jeda";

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
  return memenuhiTigaBulan ? (
    <KotakPesan jenis="info">Jeda pemberitahuan {hari} hari, sudah memenuhi batas tiga bulan.</KotakPesan>
  ) : (
    <KotakPesan jenis="peringatan">Jeda pemberitahuan {hari} hari, kurang dari tiga bulan.</KotakPesan>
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
    <form ref={formRef} action={aksi} className="min-w-0 rounded-md border-[1.5px] border-hitam bg-white" noValidate>
      <h2 className="border-b border-garis px-5 py-4 font-judul text-2xl font-bold sm:px-6">Hasil bacaan AI</h2>
      <div className="flex flex-col gap-5 px-5 py-5 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2">
          {KOLOM_TEKS.map((k) => (
            <Field key={k.nama} label={k.label} htmlFor={k.nama} error={galat(k.nama)}>
              <Input
                id={k.nama}
                name={k.nama}
                defaultValue={nilai(k.nama)}
                inputMode={k.mode}
                placeholder="Tidak disebutkan"
                salah={!!galat(k.nama)}
              />
            </Field>
          ))}
          <Field label="Tanggal diumumkan" htmlFor="tglDiumumkan" error={galat("tglDiumumkan")}>
            <Input
              id="tglDiumumkan"
              name="tglDiumumkan"
              type="date"
              value={tglDiumumkan}
              onChange={(e) => setTglDiumumkan(e.target.value)}
              salah={!!galat("tglDiumumkan")}
            />
          </Field>
          <Field label="Tanggal berlaku" htmlFor="tglBerlaku" error={galat("tglBerlaku")}>
            <Input
              id="tglBerlaku"
              name="tglBerlaku"
              type="date"
              value={tglBerlaku}
              onChange={(e) => setTglBerlaku(e.target.value)}
              salah={!!galat("tglBerlaku")}
            />
          </Field>
          {KOLOM_RUPIAH.map((k) => (
            <Field key={k.nama} label={k.label} htmlFor={k.nama} error={galat(k.nama)}>
              <Input
                id={k.nama}
                name={k.nama}
                defaultValue={nilai(k.nama)}
                inputMode="numeric"
                placeholder="Tidak disebutkan"
                salah={!!galat(k.nama)}
              />
            </Field>
          ))}
        </div>

        <div aria-live="polite" className="flex flex-col gap-5 empty:hidden">
          <KotakJeda diumumkan={tglDiumumkan} berlaku={tglBerlaku} />

          {!tglBerlaku && (
            <div className="rounded-sm bg-[#FFF4C2] px-4 py-3 text-sm text-hitam">
              Tanggal berlaku tidak ditemukan di pengumuman. AI tidak menebak. Isi tanggalnya sendiri.
            </div>
          )}
        </div>

        {state.error && <KotakPesan jenis="error">{state.error}</KotakPesan>}

        <div className="flex flex-col gap-3 sm:flex-row">
          <Tombol type="submit" sedangMemproses={memproses} teksMemproses="Menyimpan…">
            Sudah benar, hitung dampaknya
          </Tombol>
          <TombolLink href="/pengumuman" varian="sekunder">
            Kembali
          </TombolLink>
        </div>
      </div>
    </form>
  );
}
