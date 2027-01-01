import { expect, type Locator, type Page } from "@playwright/test";

/** Membuat toko demo baru (data bersih) lewat tombol "Coba demo" di landing. */
export async function cobaDemo(page: Page): Promise<void> {
  await page.goto("/");
  await page.getByRole("button", { name: "Coba demo" }).first().click();
  await page.waitForURL("**/ringkasan");
}

/** Kartu produk di grid toko simulasi. */
export function kartuToko(page: Page, nama: string): Locator {
  return page
    .getByRole("list", { name: "Produk di toko" })
    .getByRole("listitem")
    .filter({ has: page.getByText(nama, { exact: true }) });
}

/**
 * Harga utama di label kartu toko. Label harga baru juga memuat "tadinya RpX"; harga utama
 * selalu tampil lebih dulu, jadi yang pertama cocok adalah harga yang sedang berlaku.
 */
export function hargaToko(page: Page, nama: string): Locator {
  return kartuToko(page, nama)
    .getByText(/^Rp\d{1,3}(\.\d{3})*$/)
    .first();
}

/** Kartu usulan di /usulan, dicari dari judulnya. */
export function kartuUsulan(page: Page, judul: string): Locator {
  return page.getByRole("article", { name: judul });
}

export async function bukaToko(page: Page): Promise<void> {
  await page.goto("/toko");
  await expect(page.getByRole("heading", { name: "Riwayat perubahan harga" })).toBeVisible();
}

export async function bukaUsulan(page: Page): Promise<void> {
  await page.goto("/usulan");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
}

/** Baris riwayat di tabel desktop /toko. */
export function barisRiwayat(page: Page, nama: string): Locator {
  return page.getByRole("row").filter({ has: page.getByRole("rowheader", { name: nama, exact: true }) });
}
