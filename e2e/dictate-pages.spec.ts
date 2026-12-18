import { invokedCommandPayloads, invokedCommands, test } from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings-navigation";
import { expect, type Page } from "@playwright/test";

const CLEAR_STYLE = /^Clear/;
const COPY_ONLY = /^Copy only/;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
    // The last dictation strip reads History; the real backend answers a list.
    state.invokeDefaults.get_history_entries = [];
    state.invokeDefaults.list_prompts = [
      { id: "correct", instruction: "", locked: true, name: "Correct" },
      { id: "natural", instruction: "", locked: true, name: "Natural" },
      { id: "clear", instruction: "", locked: true, name: "Clear" },
    ];
    const respond = state.respond;
    state.respond = (command, args) => {
      if (command === "plugin:store|get") {
        return [
          {
            bindings: {
              transcribe: {
                current_binding: "Alt+Space",
                default_binding: "Alt+Space",
                description: "Converts your speech into text.",
                id: "transcribe",
                name: "Transcribe",
              },
            },
            clipboard_handling: "dont_modify",
            custom_words: [],
            dictation_prompt: "natural",
            paste_method: "ctrl_v",
            push_to_talk: false,
          },
          true,
        ];
      }
      return respond(command, args);
    };
  });
});

// Missing pieces Echo reports before the first dictation.
const blockFirstDictation = (page: Page) =>
  page.addInitScript(() => {
    Object.assign(window.__ECHO_TEST_STATE__.invokeDefaults, {
      get_microphone_permission_status: "not_determined",
    });
  });

test("record shows the shortcut, the microphone and an empty last dictation", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted");
  await expect(page.getByText("Your dictations play back here.")).toBeVisible();
  await expect(page.getByText("Started with", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("switch", { name: "Hold to talk", exact: true })
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Microphone", exact: true })
      .getByRole("combobox", { name: "Main", exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Change Dictate shortcut", exact: true })
  ).toBeVisible();
  await expect(page.getByText("⌥ Space, pressed once")).toBeVisible();
});

test("record new starts a dictation", async ({ page }) => {
  await page.goto("/?accessibility=granted");
  await page.getByRole("button", { name: "Record new", exact: true }).click();
  await expect
    .poll(() => invokedCommands(page))
    .toContain("start_transcription_from_overlay");
});

test("clean up picks a style by its example", async ({ page }) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Dictate", "Clean up");
  const styles = page.getByRole("radiogroup", { name: "Clean-up style" });
  await styles.getByRole("radio", { name: CLEAR_STYLE }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "set_dictation_prompt"))
    .toContain('{"prompt":"clear"}');
});

test("fix words adds a custom word", async ({ page }) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Dictate", "Fix words");
  await page.getByRole("textbox", { name: "Add a word" }).fill("Kubernetes");
  await page.getByRole("button", { name: "Add word", exact: true }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "update_custom_words"))
    .toContain('{"words":["Kubernetes"]}');
  await expect(
    page.getByRole("button", { name: "Remove Kubernetes", exact: true })
  ).toBeVisible();
});

test("fix words says why a word can't be added", async ({ page }) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Dictate", "Fix words");
  const field = page.getByRole("textbox", { name: "Add a word" });
  await field.fill("two words");
  await expect(
    page.getByRole("alert").filter({ hasText: "One word at a time" })
  ).toHaveText("One word at a time, without spaces.");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(
    page.getByRole("button", { name: "Add word", exact: true })
  ).toBeDisabled();
  await field.fill("Kubernetes");
  await expect(field).not.toHaveAttribute("aria-invalid", "true");
});

test("paste switches to copy only and drops the clipboard choice", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Dictate", "Paste");
  await expect(
    page.getByRole("tablist", { name: "Clipboard after pasting" })
  ).toBeVisible();
  await page
    .getByRole("radiogroup", { name: "How text arrives" })
    .getByRole("radio", { name: COPY_ONLY })
    .click();
  await expect
    .poll(() => invokedCommandPayloads(page, "change_paste_method_setting"))
    .toContain('{"method":"clipboard_only"}');
  await expect(
    page.getByRole("tablist", { name: "Clipboard after pasting" })
  ).toBeHidden();
});

test("record lists the steps left before the first dictation", async ({
  page,
}) => {
  await blockFirstDictation(page);
  await page.goto("/?accessibility=denied");
  await expect(
    page.getByText("steps before your first dictation")
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Allow microphone", exact: true })
    .click();
  await expect
    .poll(() => invokedCommands(page))
    .toContain("plugin:macos-permissions|request_microphone_permission");
  await openSettingsPage(page, "Dictate", "Transcribe");
  await expect(
    page.getByRole("switch", { name: "Translate to English", exact: true })
  ).toBeVisible();
});
