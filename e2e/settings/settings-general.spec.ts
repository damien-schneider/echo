import {
  invokedCommandPayloads,
  setAccessibilityPermission,
  test,
} from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings/settings-navigation";
import { expect, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
    const respond = state.respond;
    state.respond = (command, args) => {
      switch (command) {
        case "plugin:store|get":
          return [
            {
              bindings: {},
              history_limit: 100,
              input_tracking_enabled: true,
              input_tracking_excluded_apps: ["com.1password.1password"],
              input_tracking_idle_timeout: 5,
              overlay_dock_edge: "right",
              overlay_position: "edge",
              recording_retention_period: "preserve_limit",
            },
            true,
          ];
        case "get_installed_apps":
          return [
            ["1Password", "com.1password.1password"],
            ["Terminal", "com.apple.Terminal"],
          ];
        case "plugin:app|version":
          return "0.8.24";
        default:
          return respond(command, args);
      }
    };
  });
  await page.goto("/");
});

test("the island preview follows the dock and hides with the switch", async ({
  page,
}) => {
  await openSettingsPage(page, "General", "Island");
  await expect(
    page.getByRole("figure", { name: "Island docked on the right edge" })
  ).toBeVisible();
  await page.getByRole("switch", { name: "Show the island" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "change_overlay_position_setting"))
    .toEqual(['{"position":"none"}']);
  await expect(
    page.getByRole("figure", { name: "Island hidden" })
  ).toBeVisible();
});

test("typed text skips the apps you pick", async ({ page }) => {
  await openSettingsPage(page, "General", "Privacy");
  const skipped = page.getByRole("list", { name: "Skipped apps" });
  await expect(skipped).toContainText("1Password");

  await page.getByRole("combobox", { name: "Skip these apps" }).fill("Term");
  await page.getByRole("option", { name: "Terminal" }).click();
  await expect
    .poll(() =>
      invokedCommandPayloads(page, "change_input_tracking_excluded_apps")
    )
    .toEqual(['{"apps":["com.1password.1password","com.apple.Terminal"]}']);
  await expect(skipped).toContainText("Terminal");

  await page.getByRole("button", { name: "Stop skipping 1Password" }).click();
  await expect(skipped).not.toContainText("1Password");
});

test("typed text shows the same Accessibility state as the banner", async ({
  page,
}) => {
  await openSettingsPage(page, "General", "Privacy");
  await expect(page.getByText("Allowed", { exact: true })).toBeVisible();

  await setAccessibilityPermission(page, false);
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));

  await expect(page.getByText("Echo needs Accessibility access")).toBeVisible();
  // The banner and the typed-text row offer the same action in the same words
  await expect(page.getByRole("button", { name: "Allow access" })).toHaveCount(
    2
  );
});

test("history size steps through the allowed sizes", async ({ page }) => {
  await openSettingsPage(page, "General", "Privacy");
  await page.getByRole("button", { name: "Keep more entries" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "update_history_limit"))
    .toEqual(['{"limit":250}']);
  await expect(page.getByRole("status").filter({ hasText: "250" })).toHaveCount(
    1
  );
});

const entriesBeyondLimit = (page: Page, count: number) =>
  page.evaluate((beyond) => {
    window.__ECHO_TEST_STATE__.invokeDefaults.count_history_entries_beyond_limit =
      beyond;
  }, count);

test("a smaller history size asks before deleting entries", async ({
  page,
}) => {
  await openSettingsPage(page, "General", "Privacy");
  await entriesBeyondLimit(page, 30);
  await page.getByRole("button", { name: "Keep fewer entries" }).click();

  const confirm = page.getByRole("button", {
    name: "Click again to delete the 30 oldest entries.",
  });
  await expect(confirm).toBeVisible();
  expect(await invokedCommandPayloads(page, "update_history_limit")).toEqual(
    []
  );

  await confirm.click();
  await expect
    .poll(() => invokedCommandPayloads(page, "update_history_limit"))
    .toEqual(['{"limit":50}']);
  await expect(page.getByText("Deleted the 30 oldest entries.")).toBeVisible();
});

test("a smaller history size that deletes nothing applies at once", async ({
  page,
}) => {
  await openSettingsPage(page, "General", "Privacy");
  await entriesBeyondLimit(page, 0);
  await page.getByRole("button", { name: "Keep fewer entries" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "update_history_limit"))
    .toEqual(['{"limit":50}']);
});

test("the recordings folder shows its path and opens", async ({ page }) => {
  await openSettingsPage(page, "General", "Privacy");
  await expect(
    page.getByText("~/Library/Application Support/com.echo/recordings")
  ).toBeVisible();
  await page.getByRole("button", { name: "Show in Finder" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "open_recordings_folder"))
    .toHaveLength(1);
});

test("About shows the version, checks for updates and links out", async ({
  page,
}) => {
  await page.getByRole("button", { name: "About Echo" }).click();
  const about = page.getByRole("dialog", { name: "About Echo" });
  await expect(about).toContainText("Version 0.8.24");
  await expect(about).toContainText("Up to date");

  await about.getByRole("button", { name: "Check again" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "check_for_updates"))
    .toHaveLength(1);

  await about.getByRole("button", { name: "GitHub" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "plugin:opener|open_url"))
    .toEqual(['{"url":"https://github.com/damien-schneider/echo"}']);
});

test("Startup saves both launch choices", async ({ page }) => {
  await openSettingsPage(page, "General", "Startup");
  await page.getByRole("switch", { name: "Launch at login" }).click();
  await page.getByRole("switch", { name: "Open the window at launch" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "change_autostart_setting"))
    .toEqual(['{"enabled":true}']);
  await expect
    .poll(() => invokedCommandPayloads(page, "change_start_hidden_setting"))
    .toEqual(['{"enabled":true}']);
});

test("Sounds plays the start and stop, and saves the volume and muting", async ({
  page,
}) => {
  await openSettingsPage(page, "General", "Sounds");
  await page.getByRole("button", { name: "Play the sound" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "play_test_sound"))
    .toEqual(['{"soundType":"start"}', '{"soundType":"stop"}']);

  await page.getByRole("slider", { name: "Volume" }).focus();
  await page.keyboard.press("ArrowLeft");
  await expect
    .poll(() =>
      invokedCommandPayloads(page, "change_audio_feedback_volume_setting")
    )
    .not.toEqual([]);

  await page.getByRole("switch", { name: "Mute other audio" }).click();
  await expect
    .poll(() =>
      invokedCommandPayloads(page, "change_mute_while_recording_setting")
    )
    .toEqual(['{"enabled":true}']);

  await page.getByRole("switch", { name: "Recording sounds" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "change_audio_feedback_setting"))
    .toEqual(['{"enabled":false}']);
  await expect(
    page.getByRole("button", { name: "Play the sound" })
  ).toBeDisabled();
});

test("Advanced saves logging choices and opens the log folder", async ({
  page,
}) => {
  await openSettingsPage(page, "General", "Advanced");
  await page.getByRole("switch", { name: "Debug logging" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "change_debug_logging_setting"))
    .toEqual(['{"enabled":true}']);

  await page.getByRole("combobox", { name: "Log level" }).click();
  await page.getByRole("option", { name: "Debug" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "set_log_level"))
    .toEqual(['{"level":2}']);

  await expect(page.getByText("~/Library/Logs/com.echo")).toBeVisible();
  await page.getByRole("button", { name: "Show in Finder" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "open_log_dir"))
    .toHaveLength(1);

  await page.getByRole("slider", { name: "Correction strength" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() =>
      invokedCommandPayloads(page, "change_word_correction_threshold_setting")
    )
    .not.toEqual([]);
});
