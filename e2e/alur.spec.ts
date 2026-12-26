import { expect, test, type Page } from "@playwright/test";
import { barisRiwayat, bukaToko, bukaUsulan, cobaDemo, hargaToko, kartuToko, kartuUsulan } from "./bantu";

const KOLOM_BACAAN = [
  "Marketplace",
  "Kategori",
  "Potongan lama",
  "Potongan baru",
  "Tanggal diumumkan",
  "Tanggal berlaku",
  "Biaya proses",
  "Batas maksimal",
];

/** Setujui usulan dengan harga yang terisi; mengembalikan harga itu sebagai "RpX". */
async function setujui(page: Page, judul: string): Promise<string> {
  const kartu = kartuUsulan(page, judul);
  await expect(kartu).toBeVisible();
  const harga = `Rp${await kartu.getByLabel("Harga baru (Rp)").inputValue()}`;
  await kartu.getByRole("button", { name: "Setujui" }).click();
  await expect(kartu.getByText("Disetujui", { exact: true })).toBeVisible();
  await expect(kartu.getByRole("button", { name: "Ubah pilihan" })).toBeVisible();
  return harga;
}

test.describe("alur utama", () => {
  test("tempel pengumuman sampai harga baru disetujui", async ({ page }) => {
    await cobaDemo(page);

    await page.goto("/pengumuman");
    await expect(page.getByRole("heading", { name: "Ada pengumuman biaya baru?" })).toBeVisible();
    await page.getByRole("button", { name: "Lengkap" }).click();
    await expect(page.getByLabel("Isi pengumuman")).toHaveValue(/Untuk kategori Fashion/);
    await page.getByRole("button", { name: "Baca dengan AI" }).click();

    await page.waitForURL(/\/pengumuman\/\d+\/periksa$/);
    await expect(page.getByRole("heading", { name: "Apakah bacaan AI sudah benar?" })).toBeVisible();
    for (const label of KOLOM_BACAAN) {
      await expect(page.getByLabel(label, { exact: true })).toBeVisible();
    }
    await expect(page.getByLabel("Marketplace", { exact: true })).toHaveValue("Marketplace A");
    await expect(page.getByLabel("Kategori", { exact: true })).toHaveValue("Fashion");
    await expect(page.getByLabel("Potongan lama", { exact: true })).toHaveValue(/^8/);
    await expect(page.getByLabel("Potongan baru", { exact: true })).toHaveValue(/^15/);
    await expect(page.getByLabel("Tanggal diumumkan", { exact: true })).toHaveValue("2026-10-01");
    await expect(page.getByLabel("Tanggal berlaku", { exact: true })).toHaveValue("2027-01-01");
    await expect(page.getByLabel("Biaya proses", { exact: true })).toHaveValue(/1\.?250/);
    await expect(page.getByLabel("Batas maksimal", { exact: true })).toHaveValue("");
    await expect(page.getByLabel("Batas maksimal", { exact: true })).toHaveAttribute("placeholder", "Tidak disebutkan");
    await expect(page.getByText("Jeda pemberitahuan 92 hari, sudah memenuhi batas tiga bulan.")).toBeVisible();

    // Sorotan: bagian teks yang dipakai AI ditandai <mark>.
    const sorotan = page.locator("mark");
    await expect(sorotan.filter({ hasText: "Fashion" }).first()).toBeVisible();
    await expect(sorotan.filter({ hasText: "15%" }).first()).toBeVisible();
    await expect(sorotan.filter({ hasText: "1 Januari 2027" }).first()).toBeVisible();
    await expect(page.getByText("Bagian kuning adalah kata yang dipakai AI.")).toBeVisible();

    await page.getByRole("button", { name: "Sudah benar, hitung dampaknya" }).click();
    await page.waitForURL(/\/pengumuman\/\d+\/hitung$/);
    await expect(page.getByRole("heading", { name: "Hitungan selesai" })).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("6 langkah dikerjakan. Semua tercatat dan bisa kamu lihat lagi.")).toBeVisible();
    await expect(page.getByText("Sekarang giliranmu memutuskan.")).toBeVisible();
    await page.getByRole("link", { name: /^Lihat \d+ usulan$/ }).click();

    await page.waitForURL("**/usulan");
    await expect(page.getByRole("heading", { name: /^\d+ usulan untuk kamu putuskan$/ })).toBeVisible();
    const kartuChino = kartuUsulan(page, "Naikkan harga celana chino");
    await expect(kartuChino).toBeVisible();
    await expect(kartuChino.getByText("Rp95.000", { exact: true })).toBeVisible();

    // Sebelum Setujui, harga di toko belum berubah.
    await bukaToko(page);
    await expect(page.getByRole("heading", { name: "Harga di toko belum berubah" })).toBeVisible();
    await expect(hargaToko(page, "Celana chino")).toHaveText("Rp95.000");
    await expect(kartuToko(page, "Celana chino")).toContainText("harga tetap");
    await expect(page.getByText(/^Belum ada harga yang disetujui\./)).toBeVisible();

    await bukaUsulan(page);
    const hargaBaru = await setujui(page, "Naikkan harga celana chino");
    expect(hargaBaru).not.toBe("Rp95.000");

    await bukaToko(page);
    await expect(page.getByRole("heading", { name: "1 harga di toko sudah berubah" })).toBeVisible();
    await expect(hargaToko(page, "Celana chino")).toHaveText(hargaBaru);
    await expect(kartuToko(page, "Celana chino")).toContainText("tadinya Rp95.000");
    const baris = barisRiwayat(page, "Celana chino");
    await expect(baris).toHaveCount(1);
    await expect(baris).toContainText(`Rp95.000 ke ${hargaBaru}`);
    await expect(baris).toContainText("Pemilik toko");
    await expect(baris.getByRole("button", { name: "Ajukan harga lama Celana chino" })).toBeVisible();
  });

  test("mengembalikan harga lama lewat usulan baru yang harus disetujui", async ({ page }) => {
    await cobaDemo(page);
    await bukaUsulan(page);
    const hargaBaru = await setujui(page, "Naikkan harga celana chino");

    await bukaToko(page);
    await expect(hargaToko(page, "Celana chino")).toHaveText(hargaBaru);
    await barisRiwayat(page, "Celana chino").getByRole("button", { name: "Ajukan harga lama Celana chino" }).click();
    await expect(barisRiwayat(page, "Celana chino").getByRole("link", { name: "Menunggu persetujuan" })).toBeVisible();

    // Mengajukan saja tidak mengubah harga.
    await page.reload();
    await expect(hargaToko(page, "Celana chino")).toHaveText(hargaBaru);

    await bukaUsulan(page);
    const kartuKembali = kartuUsulan(page, "Kembalikan harga celana chino");
    await expect(kartuKembali).toBeVisible();
    await expect(kartuKembali.getByText("Diajukan dari riwayat harga.")).toBeVisible();
    await expect(kartuKembali.getByLabel("Harga baru (Rp)")).toBeDisabled();
    await expect(kartuKembali.getByLabel("Harga baru (Rp)")).toHaveValue("95.000");

    await bukaToko(page);
    await expect(hargaToko(page, "Celana chino")).toHaveText(hargaBaru);

    await bukaUsulan(page);
    await setujui(page, "Kembalikan harga celana chino");

    await bukaToko(page);
    await expect(hargaToko(page, "Celana chino")).toHaveText("Rp95.000");
    await expect(page.getByRole("heading", { name: "Harga di toko belum berubah" })).toBeVisible();
    const baris = barisRiwayat(page, "Celana chino");
    await expect(baris).toHaveCount(2);
    await expect(baris.filter({ hasText: `${hargaBaru} ke Rp95.000` })).toHaveCount(1);
  });

  test("menolak usulan tidak mengubah harga", async ({ page }) => {
    await cobaDemo(page);
    await bukaUsulan(page);
    const kartu = kartuUsulan(page, "Naikkan harga kaos polos katun");
    await kartu.getByRole("button", { name: "Tolak" }).click();
    await expect(kartu.getByText("Ditolak", { exact: true })).toBeVisible();
    await expect(kartu.getByRole("button", { name: "Ubah pilihan" })).toBeVisible();

    await bukaToko(page);
    await expect(page.getByRole("heading", { name: "Harga di toko belum berubah" })).toBeVisible();
    await expect(hargaToko(page, "Kaos polos katun")).toHaveText("Rp30.000");
    await expect(kartuToko(page, "Kaos polos katun")).toContainText("harga tetap");
    await expect(page.getByText(/tetap Rp30\.000, rugi Rp250 tiap\s+pesanan\./)).toBeVisible();
    await expect(page.getByText(/^Belum ada harga yang disetujui\./)).toBeVisible();
  });
});
