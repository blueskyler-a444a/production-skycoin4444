import { expect, test } from "@playwright/test";

test.describe("critical journeys smoke", () => {
  test("email signup and login pages render", async ({ page }) => {
    await page.goto("/signup");
    await expect(page.getByTestId("login-method-tabs")).toBeVisible();
    await page.getByTestId("login-tab-email").click();
    await expect(page.getByTestId("email-auth-form")).toBeVisible();
    await page.goto("/login");
    await expect(page.getByTestId("email-auth-card")).toBeVisible();
  });

  test("guest blackjack, roulette, and crash tables load", async ({ page }) => {
    await page.goto("/game/blackjack");
    await expect(page.getByRole("heading", { name: "Blackjack" })).toBeVisible();
    await page.goto("/game/roulette");
    await expect(page.locator("body")).toContainText(/roulette/i);
    await page.goto("/game/crash");
    await expect(page.locator("body")).toContainText(/crash/i);
  });

  test("shop catalog and cart are reachable", async ({ page }) => {
    await page.goto("/shop");
    await expect(page.locator("body")).toContainText(/shop|market/i);
    await page.goto("/shop/cart");
    await expect(page.locator("body")).toContainText(/cart/i);
  });

  test("feed is reachable and posting stays gated for guests", async ({ page }) => {
    await page.goto("/feed");
    await expect(page.locator("body")).toContainText(/Hope AI can help explain posts|feed/i);
    await expect(page.getByRole("link", { name: "Sign In" })).toBeVisible();
    await expect(page.getByPlaceholder("What's on your mind? Share with the world...")).toHaveCount(0);
  });

  test("HOPE guest trial chat is available", async ({ page }) => {
    await page.goto("/hope-ai");
    await expect(page.getByPlaceholder(/Guest trial|Tell Hope/i)).toBeVisible();
  });

  test("admin orders view stays gated", async ({ page }) => {
    await page.goto("/admin-orders");
    await expect(page.locator("body")).toContainText(/unpublished|Admin orders|sign/i);
  });
});
