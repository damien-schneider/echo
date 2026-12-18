import { expect, test } from "@playwright/test";

test.describe("with reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("demos rest on their final frame and offer no pause control", async ({
    page,
  }) => {
    await page.goto("/");
    const hero = page.locator("section[aria-labelledby='hero-title']");
    await page.waitForTimeout(2500);
    await expect(hero).toHaveAttribute("data-stage", "heard");
    await expect(hero).toHaveAttribute("data-playing", "false");
    await expect(
      page.getByRole("button", { name: "Pause the animation" })
    ).toHaveCount(0);
  });
});

test.describe("with motion", () => {
  test.use({ reducedMotion: "no-preference" });

  test("a demo plays only in view and pauses on request", async ({ page }) => {
    await page.goto("/");
    const dictate = page.locator("#dictation li[data-demo]").first();
    await expect(dictate).toHaveAttribute("data-playing", "false");
    await dictate.scrollIntoViewIfNeeded();
    await expect(dictate).toHaveAttribute("data-playing", "true");
    await dictate.getByRole("button", { name: "Pause the animation" }).click();
    await expect(dictate).toHaveAttribute("data-playing", "false");
    const paused = await dictate.getAttribute("data-stage");
    await page.waitForTimeout(2500);
    await expect(dictate).toHaveAttribute("data-stage", paused ?? "");
    await dictate.getByRole("button", { name: "Play the animation" }).click();
    await expect(dictate).toHaveAttribute("data-playing", "true");
  });

  test("pressing a shortcut's keys plays it in its stage", async ({ page }) => {
    await page.goto("/");
    const polish = page.locator("#dictation li[data-demo]").nth(1);
    await polish.scrollIntoViewIfNeeded();
    await polish
      .getByRole("button", { name: "Show Polish in the example above" })
      .click();
    await expect(polish).toHaveAttribute("data-stage", "pressed");
  });
});

test("the mobile menu closes with Escape", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const navigation = page.getByRole("button", { name: "Toggle navigation" });
  await navigation.click();
  await expect(page.locator("#echo-navigation")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(navigation).toHaveAttribute("aria-expanded", "false");
});
