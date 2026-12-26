import { expect, test } from "@playwright/test";
import { cobaDemo } from "./bantu";

test.use({ viewport: { width: 390, height: 844 } });

test("ringkasan di HP 390px tidak punya scroll horizontal", async ({ page }) => {
  await cobaDemo(page);
  await expect(page.getByText("Untung per pesanan, kategori Fashion")).toBeVisible();
  const lebar = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    layar: document.documentElement.clientWidth,
  }));
  expect(lebar.scroll).toBeLessThanOrEqual(lebar.layar);
});
