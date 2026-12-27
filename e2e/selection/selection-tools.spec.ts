import { invokedCommandPayloads, test } from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings/settings-navigation";
import { expect, type Page } from "@playwright/test";

/** Saves packs and gives them back, and refuses a tool without a name as the backend does. */
const keepSettings = () => {
  const state = window.__ECHO_TEST_STATE__;
  const respond = state.respond;
  const saved: Record<string, unknown> = {
    audio_feedback: true,
    bindings: {},
    polish_prompt: "natural",
    push_to_talk: true,
  };
  const packsIn = (args: unknown) =>
    typeof args === "object" && args !== null && "packs" in args
      ? args.packs
      : [];
  state.respond = (command, args) => {
    const fallback = respond(command, args);
    if (command === "plugin:store|get") {
      return [{ ...saved }, true];
    }
    if (command === "get_installed_apps") {
      return [
        ["Slack", "com.tinyspeck.slackmacgap"],
        ["Notes", "com.apple.Notes"],
      ];
    }
    if (command === "change_own_tool_packs") {
      const packs = packsIn(args);
      if (JSON.stringify(packs).includes('"name":"","steps"')) {
        return Promise.reject("Give the tool a name.");
      }
      saved.own_tool_packs = packs;
      return null;
    }
    return fallback;
  };
};

const lastSavedPacks = async (page: Page) => {
  const saves = await invokedCommandPayloads(page, "change_own_tool_packs");
  return JSON.parse(saves.at(-1) ?? '{"packs":[]}').packs;
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(keepSettings);
  await page.goto("/");
  await openSettingsPage(page, "Selection", "Tools");
});

test("a built-in pack is turned off by itself", async ({ page }) => {
  const web = page.getByRole("switch", { exact: true, name: "Web" });
  await expect(web).toBeChecked();
  await web.click();

  await expect(web).not.toBeChecked();
  await expect(
    page.getByRole("switch", { exact: true, name: "Notes" })
  ).toBeChecked();
  expect(
    await invokedCommandPayloads(page, "change_disabled_tool_packs")
  ).toEqual(['{"packs":["web"]}']);
});

test("a tool made of an app and a link is created from the keyboard", async ({
  page,
}) => {
  await page.getByRole("button", { name: "New pack" }).click();
  const editor = page.getByRole("group", { name: "New tool" });
  await expect(editor.getByLabel("Name", { exact: true })).toBeFocused();

  await page.keyboard.type("Start my day");
  await editor.getByLabel("Use it when").fill("I start working");
  await editor.getByLabel("Step 1: app or link").fill("Sla");
  await page.getByRole("option", { name: "Slack" }).click();
  await editor.getByRole("button", { name: "Add step" }).click();
  await editor.getByLabel("Step 2: app or link").fill("linear.app");
  await page.keyboard.press("ControlOrMeta+s");

  await expect(editor).toHaveCount(0);
  await expect(
    page.getByRole("list", { name: "Tools in My tools" })
  ).toContainText("Opens Slack, then linear.app");
  const [pack] = await lastSavedPacks(page);
  expect(pack.tools[0]).toMatchObject({
    name: "Start my day",
    steps: [
      { kind: "open_app", name: "Slack" },
      { kind: "open_link", link: "https://linear.app" },
    ],
    used_when: "I start working",
  });
});

test("an app typed in full leaves the next button in reach", async ({
  page,
}) => {
  await page.getByRole("button", { name: "New pack" }).click();
  const editor = page.getByRole("group", { name: "New tool" });
  await editor.getByLabel("Step 1: app or link").pressSequentially("Slack");
  await editor.getByRole("button", { name: "Add step" }).click();

  await expect(editor.getByLabel("Step 2: app or link")).toBeVisible();
});

test("a tool that can’t be saved says why and keeps what was written", async ({
  page,
}) => {
  await page.getByRole("button", { name: "New pack" }).click();
  const editor = page.getByRole("group", { name: "New tool" });
  await editor.getByLabel("Use it when").fill("I start working");
  await editor.getByRole("button", { name: "Create tool" }).click();

  await expect(editor.getByRole("alert")).toContainText(
    "Give the tool a name."
  );
  await editor.getByRole("button", { name: "Close" }).click();
  await expect(page.getByText("Not created yet")).toBeVisible();
  await page.getByRole("button", { name: "Edit New tool" }).click();
  await expect(editor.getByLabel("Use it when")).toHaveValue("I start working");
});

test("a link with a place for words is tried with some", async ({ page }) => {
  await page.getByRole("button", { name: "New pack" }).click();
  const editor = page.getByRole("group", { name: "New tool" });
  await editor.getByLabel("Name", { exact: true }).fill("New task");
  await editor
    .getByLabel("Step 1: app or link")
    .fill("things:///add?title={text}");

  const tryIt = editor.getByRole("button", { name: "Try it" });
  await expect(tryIt).toBeDisabled();
  await editor.getByLabel("Words to try it with").fill("milk");
  await tryIt.click();

  await expect
    .poll(async () => {
      const [tried] = await invokedCommandPayloads(page, "try_own_tool");
      return JSON.parse(tried ?? "{}").text;
    })
    .toBe("milk");
});

test("Escape closes the suggestions first, then the tool, and the keyboard stays there", async ({
  page,
}) => {
  await page.getByRole("button", { name: "New pack" }).click();
  const editor = page.getByRole("group", { name: "New tool" });
  await editor.getByLabel("Name", { exact: true }).fill("Focus");
  const step = editor.getByLabel("Step 1: app or link");
  await step.pressSequentially("Sla");
  await expect(page.getByRole("option", { name: "Slack" })).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.getByRole("option", { name: "Slack" })).toHaveCount(0);
  await expect(editor).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(editor).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Edit Focus" })).toBeFocused();
});

test("changes to a saved tool can be given up", async ({ page }) => {
  await page.getByRole("button", { name: "New pack" }).click();
  const editor = page.getByRole("group", { name: "New tool" });
  await editor.getByLabel("Name", { exact: true }).fill("Focus");
  await editor.getByLabel("Step 1: app or link").fill("Slack");
  await editor.getByRole("button", { name: "Create tool" }).click();

  await page.getByRole("button", { name: "Edit Focus" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Deep work");
  await page.getByRole("button", { exact: true, name: "Close" }).click();
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await page.getByRole("button", { name: "Discard Focus" }).click();
  await page.getByRole("button", { name: "click again to confirm" }).click();

  await expect(page.getByText("Unsaved changes")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Edit Focus" })).toBeFocused();
});

test("a pack is renamed, turned off and deleted", async ({ page }) => {
  await page.getByRole("button", { name: "New pack" }).click();
  await page.getByRole("button", { name: "Discard" }).click();
  const name = page.getByLabel("Pack name");
  await name.fill("Work");
  await name.press("Enter");
  await expect
    .poll(async () => (await lastSavedPacks(page))[0]?.name)
    .toBe("Work");

  await page.getByRole("switch", { name: "Use Work" }).click();
  await expect
    .poll(async () => (await lastSavedPacks(page))[0]?.enabled)
    .toBe(false);

  await page.getByRole("button", { name: "Delete pack Work" }).click();
  await page.getByRole("button", { name: "click again to confirm" }).click();
  await expect(name).toHaveCount(0);
  expect(await lastSavedPacks(page)).toEqual([]);
});
