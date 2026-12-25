import { test } from "@e2e/fixtures";
import { requiredBox } from "@e2e/overlay-island-probe";
import { openSettingsPage } from "@e2e/settings-navigation";
import { expect, type Page } from "@playwright/test";

// The notch's 20px curve starts 62px from its right end; the last tab's 15px cap shares its centre.
const LAST_TAB_TO_NOTCH_END = 77;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__ECHO_TEST_STATE__.invokeDefaults.get_microphone_permission_status =
      "authorized";
  });
});

const sections = (page: Page) =>
  page.getByRole("tablist", { name: "Sections" });

const failHistory = (page: Page, isFailing: boolean) =>
  page.evaluate((fails) => {
    const state = window.__ECHO_TEST_STATE__;
    const respond = state.respond;
    state.respond = (command, args) => {
      if (command !== "get_history_entries") {
        return respond(command, args);
      }
      if (fails) {
        throw new Error("History is locked");
      }
      return [];
    };
  }, isFailing);

test("the page scrolls in one area as large as the window", async ({
  page,
}) => {
  await page.setViewportSize({ height: 440, width: 860 });
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "General", "Sounds");
  const scroller = page
    .locator('[data-control-ui="scroll-area"][data-slot="viewport"]')
    .filter({ has: page.getByRole("main") });
  expect(await requiredBox(scroller)).toEqual({
    height: 440,
    width: 860,
    x: 0,
    y: 0,
  });

  const rail = page.getByRole("navigation", { name: "General pages" });
  const resting = await requiredBox(rail);
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, 300);
  await expect
    .poll(() => scroller.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(0);
  expect(await requiredBox(rail)).toEqual(resting);

  await openSettingsPage(page, "General", "Advanced");
  await expect
    .poll(() => scroller.evaluate((element) => element.scrollTop))
    .toBe(0);
});

test("the last tab before the gear follows the notch's curve", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted");
  const distance = await sections(page)
    .getByRole("tab", { name: "Meetings", exact: true })
    .evaluate((tab) => {
      const notch = tab.closest(".dark");
      if (!notch) {
        throw new Error("The notch is missing");
      }
      return (
        notch.getBoundingClientRect().right - tab.getBoundingClientRect().right
      );
    });
  expect(distance).toBeCloseTo(LAST_TAB_TO_NOTCH_END, 1);
});

test("a tab without a written name says it on hover", async ({ page }) => {
  await page.goto("/?accessibility=granted");
  const tooltip = page.getByRole("tooltip");
  await sections(page).getByRole("tab", { name: "Meetings" }).hover();
  await expect(tooltip).toHaveText("Meetings");

  await sections(page).getByRole("tab", { name: "Dictate" }).hover();
  await expect(tooltip).toHaveCount(0);
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`tooltips use the page's text color (${colorScheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/?accessibility=granted");
    await sections(page).getByRole("tab", { name: "Meetings" }).hover();
    const pageText = await page
      .locator("body")
      .evaluate((body) => getComputedStyle(body).color);
    await expect(page.getByRole("tooltip")).toHaveCSS("color", pageText);
  });
}

test("a last dictation that failed to load can be loaded again", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Dictate", "Paste");
  await failHistory(page, true);
  await openSettingsPage(page, "Dictate", "Record");
  const retry = page.getByRole("button", { name: "Try again", exact: true });
  await expect(retry).toBeVisible();

  await failHistory(page, false);
  await retry.click();
  await expect(page.getByText("Your dictations play back here.")).toBeVisible();
  await expect(retry).toHaveCount(0);
});
