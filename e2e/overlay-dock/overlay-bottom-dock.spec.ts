import { invokedCommands, test, waitForTauriListener } from "@e2e/fixtures";
import {
  pointNative,
  requiredBox,
  settledFrame,
} from "@e2e/overlay-island/overlay-island-probe";
import { expect, type Page } from "@playwright/test";

const bottomDockUrl =
  "/src/overlay/index.html?polish=ready&overlayPlacement=bottom";

const islandPartAt = (page: Page, x: number, y: number) =>
  page.evaluate(
    (point) => {
      const hit = document.elementFromPoint(point.x, point.y);
      if (!hit?.closest('[data-component="echo-island-morph"]')) {
        return null;
      }
      return hit.closest("button")?.getAttribute("aria-label") ?? "island";
    },
    { x, y }
  );

const handleReturnsWithin = (page: Page, milliseconds: number) =>
  page.evaluate(
    (timeout) =>
      new Promise<boolean>((resolve) => {
        const observer = new MutationObserver(() => {
          if (document.querySelector(".echo-island-handle-hitbox")) {
            observer.disconnect();
            resolve(true);
          }
        });
        observer.observe(document.body, { childList: true, subtree: true });
        setTimeout(() => {
          observer.disconnect();
          resolve(false);
        }, timeout);
      }),
    milliseconds
  );

test("the pointer pressed into the bottom edge opens the dock and keeps it open", async ({
  page,
}) => {
  await page.setViewportSize({ height: 620, width: 680 });
  await page.goto(bottomDockUrl);
  await waitForTauriListener(page, "overlay-surface");
  const toolbar = page.getByRole("toolbar", { name: "Echo actions" });
  await expect(toolbar).toBeHidden();

  await page.mouse.move(340, 619);
  await expect(toolbar).toBeVisible();
  const collapsed = handleReturnsWithin(page, 400);
  await page.mouse.move(341, 619);

  expect(await collapsed).toBe(false);
});

test("hovered, a bottom dock hangs from its edge as one toolbar with settings inside it", async ({
  page,
}) => {
  await page.setViewportSize({ height: 620, width: 680 });
  await page.goto(bottomDockUrl);
  await waitForTauriListener(page, "overlay-pointer");
  const morph = page.locator('[data-component="echo-island-morph"]');
  const toolbar = page.getByRole("toolbar", { name: "Echo actions" });
  const settings = toolbar.getByRole("button", { name: "Open Echo settings" });

  await pointNative(page, true);
  await expect(settings).toBeVisible();
  // the design's Hover has no grip: the body lifts the island, the grip waits for the keyboard
  await expect(page.getByRole("button", { name: "Move the island" })).toHaveCSS(
    "opacity",
    "0"
  );
  const frame = await settledFrame(morph);
  expect(Math.round(620 - frame.y - frame.height)).toBe(0);
  expect([Math.round(frame.width), Math.round(frame.height)]).toEqual([
    236, 44,
  ]);

  const settingsBox = await requiredBox(settings);
  expect(
    await islandPartAt(
      page,
      settingsBox.x + settingsBox.width / 2,
      settingsBox.y + settingsBox.height / 2
    )
  ).toBe("Open Echo settings");
  // the shoulders flare into the edge: the frame's top corners are open screen
  expect(await islandPartAt(page, frame.x + 2, frame.y + 2)).toBeNull();

  await settings.click();
  await expect
    .poll(() => invokedCommands(page))
    .toContain("open_settings_from_overlay");
});

const SNAP_PREVIEW = "begin_recording_overlay_snap_preview";

test("the hover toolbar lifts by its body while its buttons keep their clicks", async ({
  page,
}) => {
  await page.setViewportSize({ height: 620, width: 680 });
  await page.goto(bottomDockUrl);
  await waitForTauriListener(page, "overlay-pointer");
  const settings = page
    .getByRole("toolbar", { name: "Echo actions" })
    .getByRole("button", { name: "Open Echo settings" });
  await pointNative(page, true);
  await expect(settings).toBeVisible();

  await settings.click();
  await expect
    .poll(() => invokedCommands(page))
    .toContain("open_settings_from_overlay");
  expect(await invokedCommands(page)).not.toContain(SNAP_PREVIEW);

  await page.goto(bottomDockUrl);
  await waitForTauriListener(page, "overlay-pointer");
  await pointNative(page, true);
  await expect(settings).toBeVisible();
  const frame = await settledFrame(
    page.locator('[data-component="echo-island-morph"]')
  );
  // the trailing shoulder, clear of every button
  const shoulder = {
    x: frame.x + frame.width - 30,
    y: frame.y + frame.height / 2,
  };
  expect(await islandPartAt(page, shoulder.x, shoulder.y)).toBe("island");
  await page.mouse.move(shoulder.x, shoulder.y);
  await page.mouse.down();
  await expect.poll(() => invokedCommands(page)).toContain(SNAP_PREVIEW);
  await page.mouse.up();
});

test("the hover toolbar's grip surfaces for the keyboard", async ({ page }) => {
  await page.goto(bottomDockUrl);
  await waitForTauriListener(page, "overlay-pointer");
  await pointNative(page, true);
  const grip = page.getByRole("button", { name: "Move the island" });
  await expect(grip).toHaveAttribute("data-live", "true");
  await expect(grip).toHaveCSS("opacity", "0");

  await page.keyboard.press("Tab");
  await expect(grip).toBeFocused();
  await expect(grip).toHaveCSS("opacity", "1");
});
