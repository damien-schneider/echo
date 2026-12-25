import { test } from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings-navigation";
import { expect, type Page } from "@playwright/test";

const CHANGE_SHORTCUT = /^Change /;

const SHORTCUTS = {
  chat: ["Chat", "Alt+2"],
  polish: ["Polish", "Alt+1"],
  transcribe: ["Transcribe", "Alt+Space"],
} as const;

test.beforeEach(async ({ page }) => {
  await page.addInitScript((shortcuts) => {
    const state = window.__ECHO_TEST_STATE__;
    const bindings = Object.fromEntries(
      Object.entries(shortcuts).map(([id, [name, keys]]) => [
        id,
        {
          current_binding: keys,
          default_binding: "Alt+9",
          description: "",
          id,
          name,
        },
      ])
    );
    const respond = state.respond;
    state.respond = (command, args) => {
      const answer = respond(command, args);
      return command === "plugin:store|get"
        ? [{ bindings, push_to_talk: false }, true]
        : answer;
    };
    state.invokeDefaults.get_available_microphones = [
      { index: "0", is_default: true, name: "Default" },
    ];
    state.invokeDefaults.list_prompts = [
      { id: "natural", instruction: "", locked: true, name: "Natural" },
    ];
  }, SHORTCUTS);
  await page.goto("/?accessibility=granted");
});

/** Where each control of a page's setting rows ends, rounded to the pixel. */
const rightEdges = (page: Page) =>
  page
    .getByRole("main")
    .getByRole("region")
    .getByRole("switch")
    .or(page.getByRole("main").getByRole("region").getByRole("combobox"))
    .or(page.getByRole("main").getByRole("button", { name: CHANGE_SHORTCUT }))
    .evaluateAll((controls) =>
      controls.map((control) =>
        Math.round(control.getBoundingClientRect().right)
      )
    );

for (const [tab, name, least] of [
  ["Dictate", "Record", 4],
  ["Dictate", "Transcribe", 2],
  ["Selection", "Keys", 2],
] as const) {
  test(`every control on ${tab} › ${name} ends on the same line`, async ({
    page,
  }) => {
    await openSettingsPage(page, tab, name);
    await expect
      .poll(async () => (await rightEdges(page)).length)
      .toBeGreaterThanOrEqual(least);
    expect(new Set(await rightEdges(page)).size).toBe(1);
  });
}

test("a shortcut is one button that shows its keys", async ({ page }) => {
  const change = page.getByRole("button", {
    name: "Change Transcribe shortcut",
  });
  await expect(change).toContainText("Space");
  await change.click();
  const cancel = page.getByRole("button", {
    name: "Cancel Transcribe shortcut change",
  });
  await expect(cancel).toContainText("Press keys");
  await cancel.click();
  await expect(change).toContainText("Space");
  await expect(
    page.getByRole("button", { name: "Reset Transcribe shortcut" })
  ).toBeVisible();
});
