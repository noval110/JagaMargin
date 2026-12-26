import { expect, test } from "@playwright/test";
import { cobaDemo } from "./bantu";

test.describe("masuk dan akses", () => {
  test("Coba demo di landing membuat toko contoh dan membuka ringkasan", async ({ page }) => {
    await cobaDemo(page);
    await expect(page).toHaveURL(/\/ringkasan$/);
    await expect(page.getByText("Toko Contoh").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Ringkasan" })).toBeVisible();
    await expect(page.getByText("Untung per pesanan, kategori Fashion")).toBeVisible();
  });

  test("masuk dengan akun demo", async ({ page }) => {
    await page.goto("/masuk");
    await expect(page.getByRole("heading", { name: "Masuk ke tokomu" })).toBeVisible();
    await page.getByLabel("Email").fill("demo@jagamargin.id");
    await page.getByLabel("Kata sandi").fill("demo12345");
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await page.waitForURL("**/ringkasan");
    await expect(page.getByText("Toko Contoh").first()).toBeVisible();
  });

  test("masuk gagal menampilkan pesan dan email tetap terisi", async ({ page }) => {
    await page.goto("/masuk");
    await page.getByLabel("Email").fill("demo@jagamargin.id");
    await page.getByLabel("Kata sandi").fill("sandi-salah");
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page.getByText("Email atau kata sandi salah.")).toBeVisible();
    await expect(page).toHaveURL(/\/masuk$/);
    await expect(page.getByLabel("Email")).toHaveValue("demo@jagamargin.id");
    await expect(page.getByLabel("Kata sandi")).toHaveValue("");
  });

  for (const rute of ["/ringkasan", "/produk", "/pengumuman", "/usulan", "/toko", "/pengumuman/1/periksa"]) {
    test(`rute ${rute} tanpa sesi diarahkan ke /masuk`, async ({ page }) => {
      await page.goto(rute);
      await expect(page).toHaveURL(/\/masuk$/);
      await expect(page.getByRole("heading", { name: "Masuk ke tokomu" })).toBeVisible();
    });
  }

  test("pengumuman yang tidak ada menampilkan 404", async ({ page }) => {
    await cobaDemo(page);
    const res = await page.goto("/pengumuman/999/periksa");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan." })).toBeVisible();
  });

  test("pengumuman milik toko lain menampilkan 404", async ({ page }) => {
    // Pengumuman id 1 milik toko seed (toko 1), bukan toko demo yang baru dibuat.
    await cobaDemo(page);
    const res = await page.goto("/pengumuman/1/periksa");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Halaman tidak ditemukan." })).toBeVisible();
  });
});
