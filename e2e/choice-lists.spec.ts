import { invokedCommandPayloads, test } from "@e2e/fixtures";
import { serveRecordings } from "@e2e/recording-fixture";
import { openSettingsPage } from "@e2e/settings-navigation";
import { expect, type Page } from "@playwright/test";

const DOT_PITCH = 4;

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
    const model = (
      size: string,
      label: string,
      model_name: string,
      facts: object
    ) => ({
      description: `${label} description.`,
      download_size_mb: 574,
      is_active: false,
      is_downloaded: false,
      is_downloading: false,
      is_recommended: false,
      label,
      memory_mb: 900,
      model_name,
      partial_download_mb: null,
      size,
      ...facts,
    });
    state.invokeDefaults.get_history_entries = [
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
    state.invokeDefaults.list_prompts = [
      { id: "correct", instruction: "", locked: true, name: "Correct" },
      { id: "clear", instruction: "", locked: true, name: "Clear" },
    ];
    const settings = {
      bindings: {},
      dictation_prompt: "correct",
      push_to_talk: false,
    };
    const respond = state.respond;
    state.respond = (command, args) => {
      const answer = respond(command, args);
      if (command === "plugin:store|get") {
        return [settings, true];
      }
      if (command === "set_dictation_prompt") {
        settings.dictation_prompt = "clear";
      }
      if (command === "get_transcription_model_status") {
        return "medium";
      }
      return command === "get_transcription_profiles"
        ? [
            model("small", "Small", "Whisper Small", { is_downloaded: true }),
            model("medium", "Medium", "Whisper Large v3 Turbo", {
              is_active: true,
              is_downloaded: true,
            }),
            model("large", "Large", "Whisper Large v3", {}),
          ]
        : answer;
    };
  });
});

const transcriptionModels = (page: Page) =>
  page.getByRole("radiogroup", { name: "Transcription model" });

const openTranscribe = async (page: Page) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Dictate", "Transcribe");
};

test("transcription models read as one choice, with the one in use picked", async ({
  page,
}) => {
  await openTranscribe(page);
  const models = transcriptionModels(page);
  await expect(models.getByRole("radio")).toHaveCount(3);
  await expect(
    models.getByRole("radio", { name: "Medium", exact: true })
  ).toBeChecked();
  const description = await models
    .getByText("Small description.")
    .boundingBox();
  if (!description) {
    throw new Error("The description is not on screen");
  }
  await page.mouse.click(description.x + 5, description.y + 5);
  await expect
    .poll(() => invokedCommandPayloads(page, "select_transcription_model_size"))
    .toEqual(['{"size":"small"}']);
});

test("a model that is not downloaded waits for its download button", async ({
  page,
}) => {
  await openTranscribe(page);
  const models = transcriptionModels(page);
  await expect(
    models.getByRole("radio", { name: "Large", exact: true })
  ).toBeDisabled();
  await models
    .getByRole("radio", { name: "Medium", exact: true })
    .press("ArrowDown");
  expect(
    await invokedCommandPayloads(page, "select_transcription_model_size")
  ).not.toContain('{"size":"large"}');
  await models.getByRole("button", { name: "Download Large" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "select_transcription_model_size"))
    .toContain('{"size":"large"}');
});

test("only Record replays the last dictation", async ({ page }) => {
  await page.goto("/?accessibility=granted");
  const strip = page.getByRole("region", { name: "Your last dictation" });
  await expect(strip).toBeVisible();
  for (const name of ["Transcribe", "Fix words", "Clean up", "Paste"]) {
    await openSettingsPage(page, "Dictate", name);
    await expect(strip).toHaveCount(0);
  }
});

test("picking a clean-up style moves nothing", async ({ page }) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Dictate", "Clean up");
  const styles = page.getByRole("radiogroup", { name: "Clean-up style" });
  const clear = styles.getByRole("radio", { name: "Clear", exact: true });
  const before = await clear.boundingBox();
  await clear.click();
  await expect(clear).toBeChecked();
  expect(await clear.boundingBox()).toEqual(before);
});

test("the play button sits on the waveform's dot grid", async ({ page }) => {
  await serveRecordings(page, 12);
  await page.goto("/?accessibility=granted");
  const play = page.getByRole("button", { name: "Play your last dictation" });
  await expect(play).toBeEnabled();
  const tile = await play.boundingBox();
  const wave = await page
    .getByRole("slider", { name: "Playback position" })
    .boundingBox();
  if (!(tile && wave)) {
    throw new Error("The strip is not on screen");
  }
  expect((wave.x - tile.x) % DOT_PITCH).toBeCloseTo(0, 1);
  expect(tile.y).toBeCloseTo(wave.y, 1);
  expect(tile.height).toBeCloseTo(wave.height, 1);
});
