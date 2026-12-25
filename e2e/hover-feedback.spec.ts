import { test } from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings-navigation";
import { expect, type Locator, type Page } from "@playwright/test";

const CLEAR_PENCIL = /^(Open|Edit) Clear$/;
const COPY_ONLY = /^Copy only/;
const CLEAR_STYLE = /^Clear/;
const GEAR_BUMP_CENTER = { fromRight: 30, fromTop: 20 };
const GEAR_BUMP_RADIUS = 18;

const choiceRow = (page: Page, name: RegExp) =>
  page
    .getByRole("radiogroup")
    .locator("> *")
    .filter({ has: page.getByRole("radio", { name }) });

const surfaceOf = (target: Locator) =>
  target.evaluate((element) => {
    const { backgroundColor, backgroundImage } = getComputedStyle(element);
    return `${backgroundColor} ${backgroundImage}`;
  });

/** The control's own surface changes under the pointer, in a way the eye can catch. */
const expectHoverFeedback = async (page: Page, target: Locator) => {
  await page.mouse.move(0, 0);
  const idle = await surfaceOf(target);
  await target.hover();
  await expect.poll(() => surfaceOf(target)).not.toBe(idle);
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__ECHO_TEST_STATE__.invokeDefaults.list_prompts = [
      { id: "clear", instruction: "", locked: true, name: "Clear" },
    ];
  });
});

for (const colorScheme of ["light", "dark"] as const) {
  test(`everything clickable answers the pointer (${colorScheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme });
    await page.goto("/?accessibility=granted");
    const sections = page.getByRole("tablist", { name: "Sections" });
    await expectHoverFeedback(
      page,
      sections.getByRole("tab", { name: "General", exact: true })
    );
    await expectHoverFeedback(
      page,
      sections.getByRole("tab", { name: "History", exact: true })
    );
    await expectHoverFeedback(
      page,
      page.getByRole("button", { name: "Record new", exact: true })
    );
    await expectHoverFeedback(
      page,
      page.getByRole("button", { name: "Transcribe", exact: true })
    );

    await openSettingsPage(page, "Dictate", "Clean up");
    await expectHoverFeedback(page, choiceRow(page, CLEAR_STYLE));

    await openSettingsPage(page, "Dictate", "Paste");
    await expectHoverFeedback(page, choiceRow(page, COPY_ONLY));
    await expectHoverFeedback(
      page,
      page
        .getByRole("tablist", { name: "Clipboard after pasting" })
        .getByRole("tab", { selected: false })
        .first()
    );
  });
}

test("the gear tab is a circle centered in its bump of the notch", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted");
  const gear = page
    .getByRole("tablist", { name: "Sections" })
    .getByRole("tab", { name: "General", exact: true });
  const offsets = await gear.evaluate((tab) => {
    const notch = tab.closest(".dark");
    if (!notch) {
      throw new Error("The notch is missing");
    }
    const island = notch.getBoundingClientRect();
    const box = tab.getBoundingClientRect();
    return {
      fromRight: island.right - (box.left + box.width / 2),
      fromTop: box.top + box.height / 2 - island.top,
      height: box.height,
      width: box.width,
    };
  });
  expect(offsets.fromRight).toBeCloseTo(GEAR_BUMP_CENTER.fromRight, 1);
  expect(offsets.fromTop).toBeCloseTo(GEAR_BUMP_CENTER.fromTop, 1);
  expect(offsets.width).toBeCloseTo(offsets.height, 1);
  expect(offsets.width / 2).toBeLessThan(GEAR_BUMP_RADIUS);
});

test("clicking anywhere on a prompt's row opens it", async ({ page }) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Selection", "Prompts");
  const prompts = page.getByRole("list", { name: "Prompts" });
  const pencil = page.getByRole("button", { name: CLEAR_PENCIL });
  await expect(pencil).toBeVisible();
  await prompts
    .getByRole("listitem")
    .filter({ has: pencil })
    .click({ position: { x: 300, y: 50 } });
  await expect(pencil).toBeHidden();
  await expect(prompts.getByRole("textbox").first()).toBeVisible();
});
