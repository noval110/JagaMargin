"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { aksiCobaLagi } from "@/app/_aksi/pengumuman";
import { BatangUntung, JudulHalaman, KotakPesan, LegendaBatang, Tombol, TombolLink } from "@/components";
import { formatTanggalTanpaTahun } from "@/domain/format";
import type { LogAgen, NamaFungsi, StatusLangkah } from "@/domain/types";
import type { DetailAnalisis } from "@/server/services/analisis";

const LANGKAH: { fungsi: NamaFungsi; judul: string }[] = [
  { fungsi: "simpan_tarif", judul: "Menyimpan tarif baru" },
  { fungsi: "cek_jeda_pemberitahuan", judul: "Mengecek jeda pemberitahuan" },
  { fungsi: "ambil_produk_terdampak", judul: "Mencari produk yang terdampak" },
  { fungsi: "hitung_dampak", judul: "Menghitung untung dengan tarif baru" },
  { fungsi: "bandingkan_opsi", judul: "Membandingkan pilihan tiap produk" },
  { fungsi: "buat_usulan", judul: "Menyusun usulan" },
];

const JEDA_POLLING = 700;
const JEDA_MUNCUL = 400;

const TEKS_STATUS: Record<StatusLangkah, string> = {
  selesai: "selesai",
  gagal: "gagal",
  menunggu: "menunggu",
  berjalan: "sedang berjalan",
};

/** Penanda bernomor, sejalan dengan PanelLangkah di layar usulan. */
function PenandaLangkah({ status, nomor }: { status: StatusLangkah; nomor: number }) {
  const kelas = {
    selesai: "bg-kuning text-hitam",
    gagal: "bg-oranye text-hitam",
    menunggu: "border-2 border-dashed border-abu bg-hitam text-abu",
    berjalan: "border-2 border-kuning bg-hitam text-kuning motion-safe:animate-pulse",
  }[status];
  return (
    <span
      aria-hidden="true"
      className={`relative flex size-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold ${kelas}`}
    >
      {nomor}
    </span>
  );
}

export function LayarHitung({ awal }: { awal: DetailAnalisis }) {
  const [data, setData] = useState(awal);
  const [galatMuat, setGalatMuat] = useState<"sesi" | "hilang" | null>(null);
  const [galatCoba, setGalatCoba] = useState<string | null>(null);
  const [mencoba, mulaiCoba] = useTransition();
  // Jumlah langkah yang sudah "dimunculkan". Langkah sesudahnya tampil sebagai menunggu.
  const [tampil, setTampil] = useState(0);

  const analisisId = data.analisis.id;
  const berjalan = data.analisis.status === "berjalan";
  const router = useRouter();
  const statusAnalisis = data.analisis.status;

  // Badge jumlah usulan di header ada di layout, yang tidak dimuat ulang oleh polling.
  useEffect(() => {
    if (statusAnalisis === "selesai") router.refresh();
  }, [statusAnalisis, router]);

  useEffect(() => {
    if (!berjalan) return;
    let batal = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const kendali = new AbortController();

    async function tanya() {
      try {
        const res = await fetch(`/api/analisis/${analisisId}`, { cache: "no-store", signal: kendali.signal });
        if (res.ok) {
          const baru = (await res.json()) as DetailAnalisis;
          if (batal) return;
          setData(baru);
          setGalatMuat(null);
          if (baru.analisis.status !== "berjalan") return;
        } else if (res.status === 401 || res.status === 404) {
          if (!batal) setGalatMuat(res.status === 401 ? "sesi" : "hilang");
          return;
        }
      } catch {
        if (batal) return;
      }
      if (!batal) timer = setTimeout(tanya, JEDA_POLLING);
    }

    timer = setTimeout(tanya, JEDA_POLLING);
    return () => {
      batal = true;
      kendali.abort();
      clearTimeout(timer);
    };
  }, [berjalan, analisisId]);

  const langkah: (LogAgen | undefined)[] = LANGKAH.map((l) => data.langkah.find((x) => x.fungsi === l.fungsi));
  const sudahDikerjakan = langkah.findIndex((l) => !l || l.status === "menunggu");
  const target = sudahDikerjakan === -1 ? LANGKAH.length : sudahDikerjakan;

  useEffect(() => {
    if (tampil >= target) return;
    const t = setTimeout(() => setTampil((n) => n + 1), JEDA_MUNCUL);
    return () => clearTimeout(t);
  }, [tampil, target]);

  const statusTampil = (i: number): StatusLangkah => (i < tampil ? (langkah[i]?.status ?? "menunggu") : "menunggu");

  const nGagal = data.langkahGagal;
  const tampilGagal = data.analisis.status === "gagal" && nGagal !== null && tampil >= nGagal;
  const tampilSelesai = data.analisis.status === "selesai" && tampil >= LANGKAH.length;
  const dampakTampil = statusTampil(3) === "selesai";
  const jumlahSelesai = LANGKAH.filter((_, i) => statusTampil(i) === "selesai").length;

  const judul = tampilGagal
    ? `Hitungan berhenti di langkah ${nGagal}`
    : tampilSelesai
      ? "Hitungan selesai"
      : "AI sedang menghitung";
  const subjudul = tampilGagal
    ? "Kamu tidak perlu mengulang dari awal."
    : tampilSelesai
      ? "6 langkah dikerjakan. Semua tercatat dan bisa kamu lihat lagi."
      : "Langkah muncul satu per satu. Tidak ada harga yang berubah.";

  function cobaLagi() {
    setGalatCoba(null);
    mulaiCoba(async () => {
      const hasil = await aksiCobaLagi(analisisId);
      if (!hasil.ok) {
        setGalatCoba(hasil.error);
        return;
      }
      // Agen sudah dijadwalkan ulang di server; tandai berjalan supaya polling hidup lagi.
      setData((d) => ({
        ...d,
        analisis: { ...d.analisis, status: "berjalan" },
        langkahGagal: null,
        langkah: d.langkah.map((l) =>
          l.status === "gagal" || l.status === "berjalan" ? { ...l, status: "menunggu", ringkasan: null } : l,
        ),
      }));
    });
  }

  return (
    <>
      <JudulHalaman
        judul={judul}
        subjudul={subjudul}
        aksi={
          data.analisis.status === "selesai" ? (
            <Tombol varian="sekunder" onClick={() => setTampil(0)}>
              Putar ulang
            </Tombol>
          ) : undefined
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div data-gelap className="min-w-0 rounded-md bg-hitam p-5 text-white sm:p-7">
          <div className="mb-5 flex items-center justify-between gap-3" aria-hidden="true">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
              <span
                className={`block h-full transition-[width] duration-300 ${tampilGagal ? "bg-oranye" : "bg-kuning"}`}
                style={{ width: `${(jumlahSelesai / LANGKAH.length) * 100}%` }}
              />
            </span>
            <span className="font-mono text-xs font-medium tracking-[0.06em] text-pucat tabular-nums">
              {jumlahSelesai}/{LANGKAH.length}
            </span>
          </div>

          <ol>
            {LANGKAH.map((def, i) => {
              const status = statusTampil(i);
              const redup = tampilGagal && nGagal !== null && i + 1 > nGagal;
              const ringkasan = status === "gagal" ? "Gagal" : status === "selesai" ? langkah[i]?.ringkasan : null;
              const terakhir = i === LANGKAH.length - 1;
              return (
                <li
                  key={def.fungsi}
                  className={`relative grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-1 pb-5 last:pb-0 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-4 ${
                    redup ? "opacity-45" : ""
                  }`}
                >
                  {!terakhir && (
                    <span
                      aria-hidden="true"
                      className={`absolute top-8 bottom-1 left-[13px] w-px ${status === "selesai" ? "bg-kuning/60" : "bg-white/20"}`}
                    />
                  )}
                  <PenandaLangkah status={status} nomor={i + 1} />
                  <div className="min-w-0 pt-0.5">
                    <p className={`text-[15px] leading-snug ${status === "menunggu" ? "text-pucat" : "font-semibold text-white"}`}>
                      {def.judul}
                      <span className="sr-only">, {TEKS_STATUS[status]}</span>
                    </p>
                    <p className="mt-0.5 font-mono text-xs break-all text-pucat/80">{def.fungsi}</p>
                  </div>
                  {ringkasan && (
                    <p
                      className={`col-start-2 text-sm font-semibold leading-snug sm:col-start-3 sm:max-w-[220px] sm:pt-1 sm:text-right ${
                        status === "gagal" ? "text-oranye" : "text-kuning"
                      }`}
                    >
                      {ringkasan}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>

          <div
            aria-live="polite"
            className="flex flex-col gap-3 [&:has(>:not(.sr-only))]:mt-6 [&_:focus-visible]:outline-hitam"
          >
            <p className="sr-only">
              {tampilGagal || tampilSelesai ? judul : `${jumlahSelesai} dari 6 langkah selesai.`}
            </p>
            {tampilSelesai && (
              <div className="flex flex-col gap-3 rounded-sm bg-kuning px-4 py-4 text-hitam sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm leading-normal">
                  <p className="font-semibold">AI berhenti di sini.</p>
                  <p className="mt-0.5">
                    {data.jumlahUsulan > 0
                      ? "Sekarang giliranmu memutuskan."
                      : "Tidak ada produk yang rugi. Tidak ada usulan."}
                  </p>
                </div>
                {data.jumlahUsulan > 0 ? (
                  <TombolLink href="/usulan" className="shrink-0">
                    Lihat {data.jumlahUsulan} usulan
                  </TombolLink>
                ) : (
                  <TombolLink href="/ringkasan" className="shrink-0">
                    Kembali ke ringkasan
                  </TombolLink>
                )}
              </div>
            )}
            {tampilGagal && nGagal !== null && (
              <div className="flex flex-col gap-3 rounded-sm bg-merahmuda px-4 py-4 text-merahtua sm:flex-row sm:items-center sm:justify-between">
                <div className="text-sm leading-normal">
                  <p className="font-semibold">AI tidak menjawab.</p>
                  <p className="mt-0.5">
                    {nGagal > 1
                      ? `Langkah 1 sampai ${nGagal - 1} sudah tersimpan. Tidak ada harga yang berubah.`
                      : "Belum ada langkah yang tersimpan. Tidak ada harga yang berubah."}
                  </p>
                  {galatCoba && <p className="mt-1 font-semibold">{galatCoba}</p>}
                </div>
                <Tombol
                  varian="bahaya"
                  className="shrink-0 whitespace-nowrap"
                  onClick={cobaLagi}
                  sedangMemproses={mencoba}
                  teksMemproses="Mengulang…"
                >
                  Coba lagi langkah {nGagal}
                </Tombol>
              </div>
            )}
            {galatMuat === "sesi" && (
              <KotakPesan
                jenis="error"
                judul="Sesimu sudah berakhir."
                aksi={
                  <TombolLink href="/masuk" varian="sekunder">
                    Masuk lagi
                  </TombolLink>
                }
              >
                Masuk lagi untuk melihat hitungan ini. Tidak ada harga yang berubah.
              </KotakPesan>
            )}
            {galatMuat === "hilang" && (
              <KotakPesan jenis="error">Status hitungan tidak bisa dimuat. Muat ulang halaman.</KotakPesan>
            )}
          </div>
        </div>

        <section className="min-w-0 overflow-hidden rounded-md border border-garis bg-white">
          <h2 className="border-b border-garis px-5 py-4 font-judul text-[26px] font-bold leading-tight sm:px-6">
            {dampakTampil
              ? data.tglBerlaku
                ? `Untung mulai ${formatTanggalTanpaTahun(data.tglBerlaku)}`
                : "Untung dengan tarif baru"
              : "Untung sekarang"}
          </h2>
          <div className="px-5 py-5 sm:px-6">
            {data.produk.length === 0 ? (
              <p className="text-sm text-redup">Belum ada produk terdampak.</p>
            ) : (
              <ul className="flex flex-col gap-5">
                {data.produk.map(({ produk, batangLama, batangBaru }) => {
                  const b = dampakTampil ? batangBaru : batangLama;
                  return (
                    <li key={produk.id}>
                      {b ? (
                        <BatangUntung nama={produk.nama} {...b} />
                      ) : (
                        <p className="text-sm">
                          {produk.nama}: <span className="text-redup">tarif belum lengkap</span>
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="border-t border-garis bg-latarkaki px-5 py-4 sm:px-6">
            <LegendaBatang />
          </div>
        </section>
      </div>
    </>
  );
}
