import { expect, test } from "@playwright/test";

test("demo journey moves from landing to local export", async ({ page }) => {
  await page.goto("/");
  await page.locator('html[data-memory-mosaic-ready="true"]').waitFor({ state: "attached" });
  await expect(page.getByRole("heading", { name: /snap it/i })).toBeVisible();
  await page.getByRole("button", { name: "Try demo", exact: true }).click();
  await page.getByRole("button", { name: /continue with demo mode/i }).click();

  await page.getByRole("button", { name: /confirm pinch/i }).click();
  await page.getByRole("button", { name: /confirm open palm/i }).click();
  await page.getByRole("button", { name: /confirm movement range/i }).click();
  await page.getByRole("button", { name: /finish calibration/i }).click();

  await page.getByRole("button", { name: /open capture studio/i }).click();
  const capture = page.getByRole("button", { name: "Capture frame", exact: true });
  for (let frame = 1; frame <= 3; frame += 1) {
    await capture.click();
    await expect(page.getByText(`${frame} / 3 CAPTURED`)).toBeVisible();
  }
  await page.getByRole("button", { name: /build my puzzle/i }).click();
  await page.getByTestId("demo-solve").click();
  await expect(page.getByText(/mosaic complete/i)).toBeVisible();
  await page.getByRole("button", { name: /decorate this memory/i }).click();

  await page.getByRole("button", { name: /add text/i }).click();
  await page.getByRole("button", { name: /preview & export/i }).click();
  await expect(page.getByRole("heading", { name: /your memory is ready/i })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: /download square/i }).click();
  await download;
  await expect(page.getByText(/export ready/i)).toBeVisible();
});
