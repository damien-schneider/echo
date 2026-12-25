import { emitTauriEvent, test, waitForTauriListener } from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings-navigation";
import { expect } from "@playwright/test";

test("notch tabs and the rail move between pages at Echo's default window size", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 680 });
  await page.goto("/?accessibility=granted");
  const sections = page.getByRole("tablist", { name: "Sections" });
  await expect(
    sections.getByRole("tab", { name: "Dictate", exact: true })
  ).toHaveAttribute("aria-selected", "true");
  await expect(
    page
      .getByRole("navigation", { name: "Dictate pages" })
      .getByRole("button", { name: "Record", exact: true })
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("heading", { name: "Dictate", exact: true, level: 1 })
  ).toBeVisible();

  await openSettingsPage(page, "General", "Startup");
  await expect(
    page.getByRole("heading", { name: "General", exact: true, level: 1 })
  ).toBeVisible();
  await expect(
    page.getByRole("switch", { name: "Open the window at launch", exact: true })
  ).toBeVisible();

  // Each tab keeps its own sub-page.
  await openSettingsPage(page, "Dictate", "Paste");
  await sections.getByRole("tab", { name: "General", exact: true }).click();
  await expect(
    page
      .getByRole("navigation", { name: "General pages" })
      .getByRole("button", { name: "Startup", exact: true })
  ).toHaveAttribute("aria-current", "page");
});

test("search jumps to a sub-page by what it holds", async ({ page }) => {
  await page.goto("/?accessibility=granted");
  await expect(page.getByRole("tablist", { name: "Sections" })).toBeVisible();
  await page.keyboard.press("ControlOrMeta+f");
  const search = page.getByRole("searchbox", { name: "Search settings" });
  await expect(search).toBeFocused();
  await search.fill("log level");
  await expect(
    page
      .getByRole("navigation", { name: "Search results" })
      .getByRole("button", { name: "Advanced", exact: true })
  ).toBeVisible();
  await search.press("Enter");
  await expect(search).toHaveValue("");
  await expect(
    page
      .getByRole("navigation", { name: "General pages" })
      .getByRole("button", { name: "Advanced", exact: true })
  ).toHaveAttribute("aria-current", "page");

  await search.fill("zzz");
  await expect(page.getByRole("status")).toHaveText("No page matches.");
});

test("other windows open a page with open-settings-section", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted");
  await waitForTauriListener(page, "open-settings-section");
  await emitTauriEvent(page, "open-settings-section", "meetings/settings");
  await expect(
    page
      .getByRole("navigation", { name: "Meetings pages" })
      .getByRole("button", { name: "Settings", exact: true })
  ).toHaveAttribute("aria-current", "page");
  await emitTauriEvent(page, "open-settings-section", "general");
  await expect(
    page.getByRole("heading", { name: "General", exact: true, level: 1 })
  ).toBeVisible();
});

test("settings rows sit in one group without dividers", async ({ page }) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "General", "Startup");
  const rows = page
    .getByRole("region", { name: "Startup", exact: true })
    .locator('[data-field-kind="field"][data-slot="group"] > *');
  await expect(rows).toHaveCount(2);
  const bounds = await rows.evaluateAll((elements) =>
    elements.map((element) => {
      const { top, bottom } = element.getBoundingClientRect();
      return { top, bottom };
    })
  );
  for (const [index, row] of bounds.entries()) {
    const next = bounds[index + 1];
    if (next) {
      expect(next.top - row.bottom).toBeLessThanOrEqual(1);
    }
  }
});

test("controls stay inside settings rows when descriptions wrap", async ({
  page,
}) => {
  await page.setViewportSize({ width: 900, height: 680 });
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Dictate", "Transcribe");
  await expect(
    page.getByRole("combobox", { name: "Spoken language", exact: true })
  ).toBeVisible();
  const overflowingControls = await page
    .locator('[data-field-kind="field"][data-slot="root"]')
    .evaluateAll((rows) =>
      rows.flatMap((row) => {
        const bounds = row.getBoundingClientRect();
        return [...row.querySelectorAll('[data-control="true"]')]
          .filter((control) => {
            const controlBounds = control.getBoundingClientRect();
            return (
              controlBounds.width > 0 &&
              (controlBounds.left < bounds.left ||
                controlBounds.right > bounds.right)
            );
          })
          .map(
            (control) =>
              control.getAttribute("aria-label") ?? control.textContent
          );
      })
    );
  expect(overflowingControls).toEqual([]);
});
