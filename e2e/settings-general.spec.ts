import {
  invokedCommandPayloads,
  setAccessibilityPermission,
  test,
} from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings-navigation";
import { expect } from "@playwright/test";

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
        case "get_app_dir_path":
          return "/Users/lea/Library/Application Support/com.echo";
        case "plugin:app|version":
          return "0.8.24";
        default:
          return respond(command, args);
      }
    };
  });
  await page.goto("/?accessibility=granted");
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

  await expect(
    page.getByText("Accessibility access is not active for this build")
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Allow" })).toBeVisible();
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
