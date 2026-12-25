import { invokedCommandPayloads, invokedCommands, test } from "@e2e/fixtures";
import { serveRecordings } from "@e2e/recording-fixture";
import { openSettingsPage } from "@e2e/settings-navigation";
import { expect, type Page } from "@playwright/test";

const CLEAR_STYLE = /^Clear/;
const COPY_ONLY = /^Copy only/;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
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
  await expect(
    page.getByRole("switch", { name: "Hold to talk", exact: true })
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Microphone", exact: true })
      .getByRole("combobox", { name: "Main", exact: true })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Change Transcribe shortcut" })
  ).toBeVisible();
});

const RECORDING_SECONDS = 12;

const keepOneDictation = (page: Page) =>
  page.addInitScript(() => {
    window.__ECHO_TEST_STATE__.invokeDefaults.get_history_entries = [
      {
        file_name: "echo-1.wav",
        id: 1,
        post_process_prompt: null,
        post_processed_text: null,
        saved: false,
        timestamp: 1_700_000_000,
        title: "Dictation",
        transcription_text: "Ship the build.",
      },
    ];
  });

test("the last dictation is named above its waveform, which seeks where you click", async ({
  page,
}) => {
  await serveRecordings(page, RECORDING_SECONDS);
  await keepOneDictation(page);
  await page.goto("/?accessibility=granted");

  const strip = page.getByRole("region", { name: "Your last dictation" });
  await expect(strip).toContainText("0:12");
  const waveform = page.getByRole("slider", { name: "Playback position" });
  const wave = await waveform.boundingBox();
  const recordNew = await page
    .getByRole("button", { name: "Record new", exact: true })
    .boundingBox();
  if (!(wave && recordNew)) {
    throw new Error("The strip is not on screen");
  }
  expect(recordNew.y + recordNew.height).toBeLessThanOrEqual(wave.y);

  await waveform.click({ position: { x: wave.width / 2, y: 4 } });
  await expect(waveform).toHaveAttribute("aria-valuenow", "6");
  await waveform.press("ArrowRight");
  await expect(waveform).toHaveAttribute("aria-valuenow", "11");
  await expect(strip).toContainText("0:11 of 0:12");
  await waveform.press("Home");
  await expect(waveform).toHaveAttribute("aria-valuenow", "0");
});

test("a history that fails to load is not shown as an empty one", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.__ECHO_TEST_STATE__.invokeDefaults.get_history_entries =
      "not a list";
  });
  await page.goto("/?accessibility=granted");
  await expect(
    page.getByText("Couldn’t load your last dictation.")
  ).toBeVisible();
});

test("a dictation whose recording is gone says so", async ({ page }) => {
  await keepOneDictation(page);
  await page.goto("/?accessibility=granted");
  await expect(
    page.getByText("Its recording is no longer kept.", { exact: false })
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Play your last dictation" })
  ).toBeDisabled();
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
