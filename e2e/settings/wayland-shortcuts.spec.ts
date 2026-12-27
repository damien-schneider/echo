import { emitTauriEvent, test, waitForTauriListener } from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings/settings-navigation";
import { expect } from "@playwright/test";

const DESKTOP_KEYS = /Super.*D/;
const NO_PORTAL = "This desktop can’t run app shortcuts.";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.__TAURI_OS_PLUGIN_INTERNALS__.platform = "linux";
    const binding = (id: string, keys: string) => ({
      current_binding: keys,
      default_binding: keys,
      description: "",
      id,
      name: id,
    });
    const state = window.__ECHO_TEST_STATE__;
    state.exactResponses.set("get_system_abilities", () => ({
      canPaste: false,
      canReadSelections: false,
      canRecordTypedText: false,
      canRunVoiceCommands: false,
      canSaveWithDoubleShift: false,
    }));
    state.invokeDefaults.get_wayland_shortcuts = [];
    state.exactResponses.set("plugin:store|get", () => [
      {
        bindings: {
          polish: binding("polish", "Ctrl+Shift+1"),
          transcribe: binding("transcribe", "ctrl+shift+space"),
        },
        double_shift_capture_enabled: true,
      },
      true,
    ]);
  });
});

test("the row shows the keys the desktop bound, not the ones Echo asked for", async ({
  page,
}) => {
  await page.goto("/");
  await openSettingsPage(page, "Dictate", "Record");
  const keys = page.getByRole("button", { name: "Change Dictate shortcut" });
  const everyApp = page.getByText("Works in every app");
  await expect(keys).toHaveAccessibleDescription("No shortcut set");
  await expect(everyApp).toHaveCount(0);

  await waitForTauriListener(page, "wayland-shortcuts-changed");
  await page.evaluate(() => {
    window.__ECHO_TEST_STATE__.invokeDefaults.get_wayland_shortcuts = [
      { id: "transcribe", trigger: "Press <Super>d" },
    ];
  });
  await emitTauriEvent(page, "wayland-shortcuts-changed", []);
  await expect(keys).toHaveAccessibleDescription(DESKTOP_KEYS);
  await expect(everyApp).toBeVisible();
});

test("a desktop that runs no shortcut says so once, and on the row", async ({
  page,
}) => {
  await page.addInitScript((reason) => {
    const failure = (bindingId: string, binding: string) => ({
      affectsEveryShortcut: true,
      binding,
      bindingId,
      reason,
    });
    window.__ECHO_TEST_STATE__.exactResponses.set(
      "get_shortcut_failures",
      () => [
        failure("transcribe", "ctrl+shift+space"),
        failure("polish", "Ctrl+Shift+1"),
      ]
    );
  }, NO_PORTAL);
  await page.goto("/");
  await expect(
    page.getByText("Couldn’t turn on Echo’s shortcuts.")
  ).toHaveCount(1);
  await openSettingsPage(page, "Dictate", "Record");
  await expect(
    page
      .getByRole("region", { name: "Shortcut", exact: true })
      .getByText(NO_PORTAL)
  ).toBeVisible();
});

test("the selection keys say what Wayland keeps from Echo", async ({
  page,
}) => {
  await page.goto("/");
  await openSettingsPage(page, "Selection", "Keys");
  await expect(page.getByText("Copy the text first.")).toBeVisible();
  await expect(
    page.getByText("Copy text in any app, then press a key.")
  ).toBeVisible();

  const keys = page.getByRole("radiogroup", { name: "Selection keys" });
  await expect(
    keys.getByRole("radio", { name: "Polish", exact: true })
  ).toHaveAccessibleDescription("Rewrites the text you copied.");
  await expect(keys.getByText("⇧")).toHaveCount(0);

  await keys.getByRole("radio", { name: "Save", exact: true }).click();
  const save = page.getByRole("switch", {
    name: "Save selection with Shift twice",
  });
  await expect(save).toBeDisabled();
  await expect(save).not.toBeChecked();
  await expect(
    page.getByText("Wayland doesn’t show Echo the Shift key")
  ).toBeVisible();
});

test("typed text has no switch where no app can be skipped", async ({
  page,
}) => {
  await page.goto("/");
  await openSettingsPage(page, "General", "Privacy");
  await expect(page.getByText("Only on a Mac for now.")).toBeVisible();
  await expect(page.getByRole("switch", { name: "Typed text" })).toHaveCount(0);
});

test("the big keycaps show the keys the desktop bound", async ({ page }) => {
  await page.addInitScript(() => {
    window.__ECHO_TEST_STATE__.invokeDefaults.get_wayland_shortcuts = [
      { id: "polish", trigger: "Press <Super>p" },
    ];
  });
  await page.goto("/");
  await openSettingsPage(page, "Selection", "Keys");
  const polish = page
    .getByRole("radiogroup", { name: "Selection keys" })
    .getByRole("radio", { name: "Polish", exact: true });
  await expect(polish.getByText("Super")).toBeVisible();
  await expect(polish.getByText("Shift")).toHaveCount(0);
});

test("an empty History promises only what can land there", async ({ page }) => {
  await page.goto("/");
  await openSettingsPage(page, "History", "Dictations");
  // The page it replaces says the same until its fade ends
  await expect(page.getByText("What you dictate lands here.")).toHaveCount(1);

  await openSettingsPage(page, "History", "Typed");
  await expect(page.getByText("Typed text isn’t kept here")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Open General › Privacy" })
  ).toHaveCount(0);

  await openSettingsPage(page, "History", "Captures");
  await expect(page.getByText("Shift twice can’t save here")).toBeVisible();
});

test("the Model page offers no voice command where none can run", async ({
  page,
}) => {
  await page.goto("/");
  await openSettingsPage(page, "Selection", "Model");
  await expect(page.getByRole("term").getByText("Tools")).toBeVisible();
  await expect(page.getByText("Voice commands")).toHaveCount(0);
});
