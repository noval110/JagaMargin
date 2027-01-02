// Uji ke Gemini sungguhan. Memakai kuota, jadi hanya jalan kalau diminta (PowerShell):
//   $env:UJI_GEMINI="1"; npx vitest run src/server/ai/gemini.test.ts; $env:UJI_GEMINI=""

import { existsSync } from "node:fs";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { resetDb } from "@/server/repo/memory";
import { getAnalisis, jalankanAnalisis } from "@/server/services/analisis";
import { bacaPengumuman, getPeriksa, simpanPeriksa } from "@/server/services/pengumuman";
import { getUsulan } from "@/server/services/usulan";
import { buatAIAsli } from "./asli";
import type { AI } from "./contract";
import { buatAIPalsu, TEKS_CONTOH } from "./palsu";

const dipakai = vi.hoisted(() => ({ ai: undefined as unknown }));
vi.mock("@/server/ai", () => ({ getAI: () => dipakai.ai as AI }));

describe.skipIf(process.env.UJI_GEMINI !== "1")("Gemini sungguhan", { timeout: 300_000 }, () => {
  beforeAll(() => {
    if (!process.env.AI_API_KEY && existsSync(".env")) process.loadEnvFile(".env");
    dipakai.ai = buatAIAsli();
    resetDb();
  });

  const MARKETPLACE_B =
    "Kepada penjual Marketplace B,\n\nMulai 1 November 2026, biaya administrasi kategori Alat tulis turun dari 6% menjadi 5% dari harga jual, maksimal Rp10.000 per pesanan. Biaya proses pesanan Rp1.000 per pesanan.\n\nDiumumkan 1 Agustus 2026.";

  it.each([
    ["lengkap", TEKS_CONTOH.lengkap],
    ["tanpa tanggal", TEKS_CONTOH.tanpaTanggal],
    ["bukan biaya", TEKS_CONTOH.bukanBiaya],
    ["biaya turun dengan batas maksimal", MARKETPLACE_B],
  ])("membaca pengumuman: %s", async (_nama, teks) => {
    const acuan = await buatAIPalsu({ jedaBaca: 0 }).bacaPengumuman({ teks });
    const h = await (dipakai.ai as AI).bacaPengumuman({ teks });
    expect(h.bukanBiaya).toBe(acuan.bukanBiaya);
    expect(h.kolom).toEqual(acuan.kolom);
  });

  it("agen menyusun usulan untuk tiga produk yang rugi", async () => {
    const baca = await bacaPengumuman(1, { teks: TEKS_CONTOH.lengkap });
    if (!baca.ok) throw new Error(baca.kode);
    const { kolom: k } = await getPeriksa(1, baca.pengumumanId);
    const periksa = await simpanPeriksa(1, baca.pengumumanId, {
      ...k, kategori: k.kategori!, persenBaru: k.persenBaru!, tglBerlaku: k.tglBerlaku!, biayaTetap: k.biayaTetap!,
    });
    if (!periksa.ok) throw new Error("periksa gagal");
    await jalankanAnalisis(periksa.analisisId);
    expect((await getAnalisis(1, periksa.analisisId)).analisis.status).toBe("selesai");
    const { kartu } = await getUsulan(1);
    expect(kartu).toHaveLength(3);
    for (const { usulan: u } of kartu) console.log(`${u.judul} (Rp${u.hargaLama} -> Rp${u.hargaBaru})\n  ${u.alasan}`);
  });
});
