import {
  emitTauriEvent,
  NOTIFICATION_URL,
  test,
  waitForFrames,
  waitForTauriListener,
} from "@e2e/fixtures";
import { expect } from "@playwright/test";

const overlayUrl = `${NOTIFICATION_URL}?polish=ready`;

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test("the listening edge appears without its trace under reduced motion", async ({
  page,
}) => {
  await page.goto(overlayUrl);
  await waitForTauriListener(page, "show-overlay");
  await emitTauriEvent(page, "show-overlay", "recording");

  await expect(page.locator(".echo-island-edge")).toHaveCSS(
    "animation-name",
    "none"
  );
  await expect(page.locator(".echo-island-edge-trace")).toHaveCSS(
    "opacity",
    "0"
  );
});

test("the voice bars hold still under reduced motion yet still rise with the voice", async ({
  page,
}) => {
  await page.goto(overlayUrl);
  await waitForTauriListener(page, "show-overlay");
  await waitForTauriListener(page, "mic-level");
  await emitTauriEvent(page, "show-overlay", "recording");

  const bar = page.locator(".echo-voice-bars > span").nth(2);
  await expect(bar).toBeVisible();
  const height = async () => (await bar.boundingBox())?.height ?? 0;
  const quiet = await height();
  await waitForFrames(page, 18);
  expect(await height()).toBe(quiet);

  await emitTauriEvent(page, "mic-level", [0.9]);
  await expect.poll(height).toBeGreaterThan(quiet);
});

test("the live wave holds its place under reduced motion yet still swells with the voice", async ({
  page,
}) => {
  await page.goto(overlayUrl);
  await waitForTauriListener(page, "show-overlay");
  await waitForTauriListener(page, "mic-level");
  await emitTauriEvent(page, "show-overlay", "recording");
  await emitTauriEvent(page, "mic-level", [0.5]);
  await emitTauriEvent(page, "transcription-progress", "Hello there");

  const wave = page.locator(".echo-finish-mark-live");
  await expect(page.locator(".echo-finish-mark")).toHaveAttribute(
    "data-stage",
    "wave"
  );
  const shape = () => wave.evaluate((path) => path.getAttribute("d"));
  const quiet = await shape();
  await waitForFrames(page, 18);
  expect(await shape()).toBe(quiet);

  await emitTauriEvent(page, "mic-level", [0.9]);
  await expect.poll(shape).not.toBe(quiet);
});
