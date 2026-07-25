import { expect, test } from "@playwright/test";

test("demo journey preserves order and Vibe Lab filter through export", async ({ page }) => {
  await page.goto("/");
  await page.locator('html[data-momenza-ready="true"]').waitFor({ state: "attached" });
  await expect(page).toHaveTitle(/Momenza/);
  await expect(page.getByRole("heading", { name: /snap it.*play it.*keep it/i })).toBeVisible();
  await page.getByRole("button", { name: "Try demo", exact: true }).click();
  await page.getByRole("button", { name: /continue with demo mode/i }).click();

  await page.getByRole("button", { name: /confirm pinch/i }).click();
  await page.getByRole("button", { name: /confirm open palm/i }).click();
  await page.getByRole("button", { name: /confirm movement range/i }).click();
  await page.getByRole("button", { name: /finish vibe check/i }).click();

  await page.getByRole("button", { name: /select portrait grid strip/i }).click();
  await page.getByRole("button", { name: /select 4 by 4 puzzle/i }).click();
  await page.getByRole("button", { name: /open momenza cam/i }).click();
  const capture = page.getByRole("button", { name: "Capture frame", exact: true });
  for (let frame = 1; frame <= 6; frame += 1) {
    await capture.click();
    await expect(page.getByText(`${frame} / 6 CAPTURED`)).toBeVisible();
  }

  const firstFrame = await page.getByAltText("Captured Momenza frame in position 1").getAttribute("src");
  await page.getByRole("button", { name: /select frame 1 to move/i }).click();
  await page.getByRole("button", { name: /move selected frame to position 6/i }).click();
  await expect(page.getByAltText("Captured Momenza frame in position 6")).toHaveAttribute("src", firstFrame ?? "");

  await page.getByRole("button", { name: /start puzzle rush/i }).click();
  await page.getByTestId("demo-solve").click();
  await expect(page.getByText(/puzzle rush complete/i)).toBeVisible();
  await page.getByRole("button", { name: /open remix studio/i }).click();

  await page.getByRole("button", { name: /apply warm filter to the complete layout/i }).click();
  await expect(page.getByTestId("editor-filter-warm")).toBeVisible();
  await page.getByRole("button", { name: /add text/i }).click();
  await page.getByRole("button", { name: /preview & export/i }).click();
  await expect(page.getByRole("heading", { name: /your memory is ready to go/i })).toBeVisible();
  await expect(page.getByTestId("final-filter-warm")).toBeVisible();
  await expect(page.getByTestId("final-photo-6")).toHaveAttribute("src", firstFrame ?? "");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /download square/i }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^momenza-memory-\d{14}\.png$/);
  await expect(page.getByText(/export ready/i)).toBeVisible();
});
