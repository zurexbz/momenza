import { expect, test } from "@playwright/test";

const multiplayerConfigured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY && process.env.MOMENZA_MULTIPLAYER_E2E === "1");

test("host and guest complete independent Momenza Together journeys", async ({ browser, baseURL }) => {
  test.skip(!multiplayerConfigured, "Requires an isolated Supabase test project and MOMENZA_MULTIPLAYER_E2E=1.");
  const hostContext = await browser.newContext();
  const guestContext = await browser.newContext();
  const host = await hostContext.newPage();
  const guest = await guestContext.newPage();

  await host.goto(baseURL || "/");
  await host.getByRole("button", { name: "Momenza Together" }).click();
  await host.getByLabel("Display name").fill("Host A");
  await host.getByLabel(/consent to accepted photos/i).check();
  await host.getByRole("button", { name: /create private room/i }).click();
  const roomCode = (await host.locator(".room-code").textContent())?.trim();
  expect(roomCode).toMatch(/^[A-Z0-9]{6}$/);

  await guest.goto(`${baseURL}/?room=${roomCode}`);
  await guest.getByRole("button", { name: "Momenza Together" }).click();
  await guest.getByLabel("Display name").fill("Guest B");
  await guest.getByLabel(/consent to accepted photos/i).check();
  await guest.getByRole("button", { name: /join private room/i }).click();
  await expect(host.getByText("Guest B")).toBeVisible();
  await host.getByRole("button", { name: "Start room" }).click();

  for (const page of [host, guest, host]) {
    await expect(page.getByText(/your turn/i).first()).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: /use camera-free frame/i }).click();
    await page.getByRole("button", { name: /next · accept frame/i }).click();
  }

  for (const page of [host, guest]) {
    await expect(page.getByTestId("demo-solve")).toBeVisible({ timeout: 30_000 });
    await page.getByTestId("demo-solve").click();
    await page.getByRole("button", { name: /open remix studio/i }).click();
  }

  for (const page of [host, guest]) {
    await expect(page.getByRole("heading", { name: /live leaderboard/i })).toBeVisible({ timeout: 30_000 });
    await page.getByRole("button", { name: /open my remix studio/i }).click();
    await page.getByRole("button", { name: /add text/i }).click();
    await page.getByRole("button", { name: /preview & export/i }).click();
    await expect(page.getByRole("heading", { name: /yours to keep/i })).toBeVisible();
  }

  await hostContext.close();
  await guestContext.close();
});

test("six-person layout exposes exactly six capacity slots", async ({ page }) => {
  test.skip(!multiplayerConfigured, "Requires an isolated Supabase test project and MOMENZA_MULTIPLAYER_E2E=1.");
  await page.goto("/");
  await page.getByRole("button", { name: "Momenza Together" }).click();
  await page.getByRole("button", { name: /portrait grid strip/i }).click();
  await expect(page.getByText("6 participant slots")).toBeVisible();
});
