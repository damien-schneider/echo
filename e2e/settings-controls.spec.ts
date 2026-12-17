import { invokedCommandPayloads, test } from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings-navigation";
import { expectSkinContrast } from "@e2e/skin-contrast";
import { expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
    const respond = state.respond;
    state.respond = (command, args) => {
      if (command === "get_microphone_permission_status") {
        return "authorized";
      }
      if (command === "plugin:store|get") {
        return [
          {
            audio_feedback: true,
            audio_feedback_volume: 1,
            start_hidden: false,
            polish_prompt: "natural",
            push_to_talk: true,
            bindings: {
              transcribe: {
                id: "transcribe",
                name: "Transcribe",
                description: "Converts your speech into text.",
                default_binding: "Alt+Space",
                current_binding: "Alt+Space",
              },
              polish: {
                id: "polish",
                name: "Polish",
                description: "Fix spelling and grammar in selected text.",
                default_binding: "Alt+Shift+Space",
                current_binding: "Alt+Shift+Space",
              },
            },
          },
          true,
        ];
      }
      return respond(command, args);
    };
  });
});

test("settings controls have labels and save keyboard changes", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "General", "Startup");
  // "Open the window at launch" is start_hidden inverted.
  const openWindow = page.getByRole("switch", {
    name: "Open the window at launch",
    exact: true,
  });
  await expect(openWindow).toBeChecked();
  await openWindow.focus();
  await page.keyboard.press("Space");
  await expect(openWindow).not.toBeChecked();
  expect(
    await invokedCommandPayloads(page, "change_start_hidden_setting")
  ).toContain('{"enabled":true}');

  await openSettingsPage(page, "General", "Sounds");
  await expect(
    page.getByRole("switch", { name: "Recording sounds", exact: true })
  ).toBeChecked();
  const volume = page.getByRole("slider", { name: "Volume", exact: true });
  await volume.focus();
  await page.keyboard.press("Home");
  await expect(volume).toHaveAttribute("aria-valuenow", "0");
  expect(
    await invokedCommandPayloads(page, "change_audio_feedback_volume_setting")
  ).toContain('{"volume":0}');
});

test("failed setting saves roll back the switch", async ({ page }) => {
  await page.goto("/?accessibility=granted&reject=change_start_hidden_setting");
  await openSettingsPage(page, "General", "Startup");
  const openWindow = page.getByRole("switch", {
    name: "Open the window at launch",
    exact: true,
  });
  await openWindow.click();
  await expect(openWindow).toBeChecked();
});

test("select portals retain the Echo skin and close back to their trigger", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted");
  const microphone = page
    .getByRole("region", { name: "Microphone", exact: true })
    .getByRole("combobox", { name: "Main", exact: true });
  await microphone.focus();
  await page.keyboard.press("Space");
  const options = page.getByRole("listbox");
  await expect(options).toBeVisible();
  await expect(
    options.locator("xpath=ancestor-or-self::*[@data-skin='echo']").first()
  ).toBeAttached();
  await page.keyboard.press("Escape");
  await expect(microphone).toBeFocused();
});

test("editing a prompt saves its text and where it runs", async ({ page }) => {
  await page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
    state.invokeDefaults.list_prompts = [
      {
        id: "natural",
        instruction: "Fix spelling and grammar.",
        locked: true,
        name: "Natural",
      },
      {
        id: "translate",
        instruction: "Translate into French.",
        locked: false,
        name: "Translate",
      },
    ];
  });
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Selection", "Prompts");
  const prompts = page.getByRole("list", { name: "Prompts" });
  await expect(prompts.getByText("Translate into French.")).toBeVisible();

  await page
    .getByRole("button", { name: "Edit Translate", exact: true })
    .click();
  const editor = page.getByRole("group", { name: "Edit Translate" });
  await expect(editor.getByLabel("Name")).toHaveValue("Translate");
  await editor.getByLabel("Instruction").fill("Translate into German.");
  await editor.getByRole("button", { name: "Chat", exact: true }).click();
  await editor.getByRole("button", { name: "Save", exact: true }).click();

  await expect
    .poll(() => invokedCommandPayloads(page, "update_prompt"))
    .toEqual([
      '{"id":"translate","instruction":"Translate into German.","name":"Translate"}',
    ]);
  await expect
    .poll(() => invokedCommandPayloads(page, "set_chat_prompt"))
    .toEqual(['{"prompt":"translate"}']);
  await expect(editor).toHaveCount(0);
});

test("a new prompt is created and can run in Chat", async ({ page }) => {
  await page.addInitScript(() => {
    const defaults = window.__ECHO_TEST_STATE__.invokeDefaults;
    defaults.list_prompts = [];
    defaults.add_prompt = {
      id: "prompt_9",
      instruction: "Reply kindly.",
      name: "Reply",
    };
  });
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Selection", "Prompts");
  await page.getByRole("button", { name: "New prompt", exact: true }).click();
  const editor = page.getByRole("group", { name: "New prompt" });
  const create = editor.getByRole("button", { name: "Create prompt" });
  await expect(create).toBeDisabled();
  await editor.getByLabel("Name").fill("Reply");
  await editor.getByLabel("Instruction").fill("Reply kindly.");
  await editor.getByRole("button", { name: "Chat", exact: true }).click();
  await create.click();
  await expect
    .poll(() => invokedCommandPayloads(page, "add_prompt"))
    .toEqual(['{"instruction":"Reply kindly.","name":"Reply"}']);
  await expect
    .poll(() => invokedCommandPayloads(page, "set_chat_prompt"))
    .toEqual(['{"prompt":"prompt_9"}']);
});

test("built-in prompts keep their wording but can change where they run", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.__ECHO_TEST_STATE__.invokeDefaults.list_prompts = [
      {
        id: "natural",
        instruction: "Fix spelling and grammar.",
        locked: true,
        name: "Natural",
      },
    ];
  });
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Selection", "Prompts");
  await page.getByRole("button", { name: "Open Natural", exact: true }).click();
  const editor = page.getByRole("group", { name: "Edit Natural" });
  await expect(editor.getByLabel("Instruction")).toHaveAttribute("readonly");
  await expect(
    editor.getByRole("button", { name: "Polish", exact: true })
  ).toBeDisabled();
  await expect(
    editor.getByRole("button", { name: "Delete prompt" })
  ).toHaveCount(0);
  await editor.getByRole("button", { name: "Dictation", exact: true }).click();
  await editor.getByRole("button", { name: "Save", exact: true }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "set_dictation_prompt"))
    .toEqual(['{"prompt":"natural"}']);
  expect(await invokedCommandPayloads(page, "update_prompt")).toEqual([]);
});

test("Echo settings remain readable in light and dark modes", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "General", "Startup");
  const appearance = page.getByRole("tablist", { name: "Appearance" });
  for (const mode of ["Light", "Dark"]) {
    await appearance.getByRole("tab", { name: mode, exact: true }).click();
    await expect(page.locator("html")).toHaveClass(
      new RegExp(`\\b${mode.toLowerCase()}\\b`)
    );
    await expectSkinContrast(page);
    await page.screenshot({
      path: testInfo.outputPath(`settings-${mode.toLowerCase()}.png`),
    });
    await page.setViewportSize({ width: 900, height: 680 });
    await page.screenshot({
      path: testInfo.outputPath(`settings-${mode.toLowerCase()}-desktop.png`),
    });
    await page.setViewportSize({ width: 1280, height: 900 });
  }
});

test("settings fit Echo's minimum window with reduced motion", async ({
  page,
}, testInfo) => {
  // Matches minWidth/minHeight of the main window in tauri.conf.json.
  await page.setViewportSize({ width: 750, height: 600 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?accessibility=granted");
  await expect(
    page.getByRole("switch", { name: "Hold to talk", exact: true })
  ).toBeVisible();
  expect(
    await page.evaluate(() =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--duration-base")
        .trim()
    )
  ).toBe("0ms");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth
    )
  ).toBe(true);
  expect(
    await page
      .locator('[data-control-ui="scroll-area"][data-slot="viewport"]')
      .evaluateAll((viewports) =>
        viewports.every(
          (viewport) => viewport.scrollWidth <= viewport.clientWidth
        )
      )
  ).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("settings-750.png") });
});
