import {
  emitTauriEvent,
  invokedCommandPayloads,
  invokedCommands,
  test,
  waitForTauriListener,
} from "@e2e/fixtures";
import { serveRecordings } from "@e2e/harness/recording";
import { openSettingsPage } from "@e2e/settings/settings-navigation";
import { expect, type Page } from "@playwright/test";

const CLEAR_STYLE = /^Clear/;
const COPY_ONLY = /^Copy only/;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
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

const blockFirstDictation = (page: Page) =>
  page.addInitScript(() => {
    Object.assign(window.__ECHO_TEST_STATE__.invokeDefaults, {
      get_microphone_permission_status: "not_determined",
    });
  });

test("record shows the shortcut, the microphone and an empty last dictation", async ({
  page,
}) => {
  await page.goto("/");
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
  await page.goto("/");
  await page.getByRole("button", { name: "Record new", exact: true }).click();
  await expect
    .poll(() => invokedCommands(page))
    .toContain("start_transcription_from_overlay");
});

test("clean up picks a style by its example", async ({ page }) => {
  await page.goto("/");
  await openSettingsPage(page, "Dictate", "Clean up");
  const styles = page.getByRole("radiogroup", { name: "Clean-up style" });
  await styles.getByRole("radio", { name: CLEAR_STYLE }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "set_dictation_prompt"))
    .toContain('{"prompt":"clear"}');
});

test("fix words adds a custom word", async ({ page }) => {
  await page.goto("/");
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
  await page.goto("/");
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
  await page.goto("/");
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

test("the last dictation plays back from the record page", async ({ page }) => {
  await page.addInitScript(() => {
    window.__ECHO_TEST_STATE__.invokeDefaults.get_history_entries = [
      {
        file_name: "echo-7.wav",
        id: 7,
        post_process_prompt: null,
        post_processed_text: null,
        saved: false,
        timestamp: Math.floor(Date.now() / 1000) - 60,
        title: "Dictation",
        transcription_text: "Sounds good, ship it.",
      },
    ];
  });
  await serveRecordings(page, 6);
  await page.goto("/");

  const play = page.getByRole("button", { name: "Play your last dictation" });
  await expect(play).toBeVisible();
  await expect(page.getByText("0:06", { exact: true })).toBeVisible();
  await play.click();
  await expect(
    page.getByRole("button", { name: "Pause your last dictation" })
  ).toBeVisible();
});

test("transcribe downloads a model and follows its progress", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
    const respond = state.respond;
    state.respond = (command, args) => {
      const answer = respond(command, args);
      // the download outlasts the test, as a real one would
      return command === "select_transcription_model_size"
        ? new Promise(() => undefined)
        : answer;
    };
  });
  await page.goto("/");
  await waitForTauriListener(page, "model-download-progress");
  await openSettingsPage(page, "Dictate", "Transcribe");

  await page
    .getByRole("button", { name: "Download Small", exact: true })
    .click();
  await expect
    .poll(() => invokedCommandPayloads(page, "select_transcription_model_size"))
    .toEqual(['{"size":"small"}']);
  await emitTauriEvent(page, "model-download-progress", {
    downloaded: 76,
    model_id: "small",
    percentage: 40,
    total: 190,
  });
  await expect(
    page.getByRole("progressbar", { name: "Small model download" })
  ).toHaveAttribute("aria-valuenow", "40");
});

test("transcribe switches to a model that is already downloaded", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const defaults = window.__ECHO_TEST_STATE__.invokeDefaults;
    const profiles = defaults.get_transcription_profiles;
    if (Array.isArray(profiles)) {
      defaults.get_transcription_profiles = profiles.map((profile) =>
        profile.size === "large" ? { ...profile, is_downloaded: true } : profile
      );
    }
  });
  await page.goto("/");
  await openSettingsPage(page, "Dictate", "Transcribe");

  await page.getByRole("button", { name: "Use Large", exact: true }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "select_transcription_model_size"))
    .toEqual(['{"size":"large"}']);
});
