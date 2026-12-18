import { expect } from "@playwright/test";
import { emitTauriEvent, test, waitForTauriListener } from "./fixtures";
import { openSettingsPage } from "./settings-navigation";

declare global {
  interface Window {
    __ECHO_DOCK_EDGE__: string;
  }
}

// The store answers with whatever edge the last drop saved.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__ECHO_DOCK_EDGE__ = "right";
    const state = window.__ECHO_TEST_STATE__;
    const respond = state.respond;
    state.respond = (command, args) =>
      command === "plugin:store|get"
        ? [
            {
              bindings: {},
              overlay_dock_edge: window.__ECHO_DOCK_EDGE__,
              overlay_dock_offset: 0.5,
              overlay_position: "edge",
            },
            true,
          ]
        : respond(command, args);
  });
  await page.goto("/?accessibility=granted");
});

test("General › Island follows a drop that moved the island to another edge", async ({
  page,
}) => {
  await openSettingsPage(page, "General", "Island");
  await expect(
    page.getByRole("figure", { name: "Island docked on the right edge" })
  ).toBeVisible();
  await waitForTauriListener(page, "settings-changed");

  await page.evaluate(() => {
    window.__ECHO_DOCK_EDGE__ = "bottom";
  });
  await emitTauriEvent(page, "settings-changed", {
    setting: "overlay_dock_edge",
  });

  await expect(
    page.getByRole("figure", { name: "Island docked on the bottom edge" })
  ).toBeVisible();
});

test("the preview keeps the docked island and its tip inside the frame on every edge", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openSettingsPage(page, "General", "Island");
  await waitForTauriListener(page, "settings-changed");
  for (const edge of ["top", "right", "bottom", "left"]) {
    await page.evaluate((value) => {
      window.__ECHO_DOCK_EDGE__ = value;
    }, edge);
    await emitTauriEvent(page, "settings-changed", null);
    const frame = page.getByRole("figure", {
      name: `Island docked on the ${edge} edge`,
    });
    await expect(frame).toBeVisible();
    const outside = await frame.evaluate((figure) => {
      const box = figure.getBoundingClientRect();
      return [...figure.querySelectorAll("*")]
        .filter((node) => getComputedStyle(node).visibility === "visible")
        .map((node) => node.getBoundingClientRect())
        .filter((rect) => rect.width > 0 && rect.height > 0)
        .filter(
          (rect) =>
            rect.left < box.left - 0.5 ||
            rect.right > box.right + 0.5 ||
            rect.top < box.top - 0.5 ||
            rect.bottom > box.bottom + 0.5
        ).length;
    });
    expect(outside, `${edge}: drawn past the frame`).toBe(0);
  }
});
