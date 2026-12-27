import {
  emitTauriEvent,
  invokedCommands,
  NOTIFICATION_URL,
  test,
  waitForTauriListener,
} from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings/settings-navigation";
import { expect, type Page } from "@playwright/test";
import type { Platform } from "@tauri-apps/plugin-os";

const runOn = (page: Page, platform: Platform) =>
  page.addInitScript((name) => {
    window.__TAURI_OS_PLUGIN_INTERNALS__.platform = name;
  }, platform);

const MICROPHONE_BANNER = /microphone access/;
const SETUP = /before your first dictation/;
const WINDOW_BUTTONS = ["Minimize", "Maximize", "Close"];

for (const { platform, count, title } of [
  { count: 1, platform: "linux", title: "Linux draws the window buttons" },
  {
    count: 0,
    platform: "windows",
    title: "Windows keeps the buttons of its own title bar",
  },
  { count: 0, platform: "macos", title: "macOS keeps its traffic lights" },
] as const) {
  test(title, async ({ page }) => {
    await runOn(page, platform);
    await page.goto("/");
    await expect(
      page.getByRole("button", { name: "About Echo" })
    ).toBeVisible();
    for (const name of WINDOW_BUTTONS) {
      await expect(page.getByRole("button", { exact: true, name })).toHaveCount(
        count
      );
    }
  });
}

for (const { hint, platform } of [
  { hint: "Enable it in System Settings.", platform: "macos" },
  { hint: "Enable it in Windows Settings.", platform: "windows" },
] as const) {
  test(`a microphone turned off points at the settings of ${platform}`, async ({
    page,
  }) => {
    await runOn(page, platform);
    await page.goto(NOTIFICATION_URL);
    await waitForTauriListener(page, "show-overlay");
    await emitTauriEvent(page, "show-overlay", {
      message: "Microphone is off for Echo.",
      notice: { code: "microphone_off" },
      state: "warning",
    });
    await expect(page.getByText(hint)).toBeVisible();
  });
}

test("the first setup sends a refused Windows user to that same switch", async ({
  page,
}) => {
  await runOn(page, "windows");
  await page.addInitScript(() => {
    Object.assign(window.__ECHO_TEST_STATE__.invokeDefaults, {
      get_microphone_permission_status: "denied",
    });
  });
  await page.goto("/");

  const setup = page.getByRole("region", { name: SETUP });
  await expect(setup).toContainText(
    "Echo can’t hear you yet. Turn on microphone access for desktop apps in Windows Settings."
  );
  await setup.getByRole("button", { name: "Open Settings" }).click();
  await expect
    .poll(() => invokedCommands(page))
    .toContain("open_microphone_settings");
});

test("a refused microphone leads to the Windows switch that governs Echo", async ({
  page,
}) => {
  await runOn(page, "windows");
  await page.addInitScript(() => {
    Object.assign(window.__ECHO_TEST_STATE__.invokeDefaults, {
      get_microphone_permission_status: "denied",
    });
  });
  await page.goto("/");
  await openSettingsPage(page, "General", "Island");

  const banner = page.getByRole("status", { name: MICROPHONE_BANNER });
  await expect(banner).toContainText(
    "Turn on microphone access for desktop apps in Windows Settings."
  );
  await banner.getByRole("button", { name: "Open Settings" }).click();

  await expect
    .poll(() => invokedCommands(page))
    .toContain("open_microphone_settings");
  await expect(banner).toContainText(
    "Windows Settings › Privacy & security › Microphone"
  );
});
