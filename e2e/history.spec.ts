import {
  emitTauriEvent,
  invokedCommandPayloads,
  invokedCommands,
  test,
  waitForTauriListener,
} from "@e2e/fixtures";
import { expect, type Page } from "@playwright/test";

const SOUNDS_GOOD = /Sounds good/;
const CAPTURE_FROM_SAFARI = /Sortformer.*Safari/;
const TYPED_IN_NOTES = /Q1: custom prompts.*Notes/;
const TYPED_TEXT = /Q1: custom prompts/;
const ALL_RAIL_ITEM = /^All/;
const ALL_COUNTS_FOUR = /All\s*4/;
const TYPED_RAIL_ITEM = /^Typed/;
const FILES_RAIL_ITEM = /^Files/;

const secondsAgo = (seconds: number) => Math.floor(Date.now() / 1000) - seconds;

const dictation = (id: number, text: string, timestamp: number) => ({
  file_name: `echo-${id}.wav`,
  id,
  post_process_prompt: null,
  post_processed_text: null,
  saved: false,
  timestamp,
  title: "Dictation",
  transcription_text: text,
});

const seedHistory = (page: Page, responses: Record<string, unknown>) =>
  page.addInitScript((seeded) => {
    Object.assign(window.__ECHO_TEST_STATE__.invokeDefaults, {
      get_captures: [],
      get_history_entries: [],
      get_input_entries: [],
      ...seeded,
    });
  }, responses);

const openHistory = async (page: Page, destination = "history/all") => {
  await page.goto("/?accessibility=granted");
  await waitForTauriListener(page, "open-settings-section");
  await emitTauriEvent(page, "open-settings-section", destination);
};

const rail = (page: Page) =>
  page.getByRole("navigation", { name: "History pages" });

test("All merges dictations, typed text and captures, newest first, grouped by day", async ({
  page,
}) => {
  await seedHistory(page, {
    get_captures: [
      {
        app_name: "Safari",
        content: "Sortformer sorts speakers by arrival time.",
        id: 1,
        timestamp: secondsAgo(120),
      },
    ],
    get_history_entries: [
      dictation(1, "Sounds good, I'll push the island fix.", secondsAgo(60)),
      dictation(2, "Ship the build.", secondsAgo(3 * 86_400)),
    ],
    get_input_entries: [
      {
        app_bundle_id: null,
        app_name: "Notes",
        content: "Q1: custom prompts",
        duration_ms: 1000,
        id: 1,
        timestamp: secondsAgo(180),
        window_title: null,
      },
    ],
  });
  await openHistory(page);

  const today = page.getByRole("region", { name: "Today" });
  await expect(today.getByRole("listitem")).toHaveText([
    SOUNDS_GOOD,
    CAPTURE_FROM_SAFARI,
    TYPED_IN_NOTES,
  ]);
  await expect(page.getByText("Ship the build.")).toBeVisible();
  await expect(
    rail(page).getByRole("button", { name: ALL_RAIL_ITEM })
  ).toHaveText(ALL_COUNTS_FOUR);

  await rail(page).getByRole("button", { name: TYPED_RAIL_ITEM }).click();
  await expect(today.getByRole("listitem")).toHaveText([TYPED_TEXT]);
});

test("a history that fails to load explains why and loads again on Try again", async ({
  page,
}) => {
  await seedHistory(page, { get_history_entries: "not a list" });
  await openHistory(page);

  const error = page.getByRole("alert").filter({
    hasText: "Couldn’t load your transcriptions",
  });
  await expect(error).toContainText(
    "get_history_entries returned unexpected data"
  );

  await page.evaluate(() => {
    window.__ECHO_TEST_STATE__.invokeDefaults.get_history_entries = [];
  });
  await error.getByRole("button", { name: "Try again" }).click();

  await expect(page.getByText("No transcriptions yet")).toBeVisible();
  await expect(page.getByRole("tablist", { name: "Sections" })).toBeVisible();
});

test("an empty history offers to transcribe a file", async ({ page }) => {
  await seedHistory(page, {});
  await openHistory(page);

  await expect(page.getByText("No transcriptions yet")).toBeVisible();
  await page.getByRole("button", { name: "Transcribe a file" }).click();

  await expect(
    page.getByText("Drop audio or video to transcribe")
  ).toBeVisible();
  await expect(
    rail(page).getByRole("button", { name: FILES_RAIL_ITEM })
  ).toHaveAttribute("aria-current", "page");
});

test("Files follows a dropped file from progress to History, and clears finished ones", async ({
  page,
}) => {
  await seedHistory(page, {});
  await openHistory(page, "dictate/record");

  await emitTauriEvent(page, "file-transcription-progress", {
    fileName: "interview.m4a",
    jobId: 1,
    message: "Transcribing 38m 0s of audio...",
    progress: 0.42,
    status: "transcribing",
  });

  const now = page.getByRole("region", { name: "Now" });
  await expect(now).toContainText("interview.m4a");
  await expect(now).toContainText("Transcribing 38m 0s of audio…");
  await expect(now.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "42"
  );

  await emitTauriEvent(page, "transcription-complete", {
    fileName: "interview.m4a",
    jobId: 1,
    text: "Welcome to the interview.",
    warning: null,
  });
  await emitTauriEvent(page, "file-transcription-progress", {
    fileName: "demo.mov",
    jobId: 2,
    message: "Extracting audio from video...",
    progress: 0,
    status: "decoding",
  });
  await emitTauriEvent(page, "file-transcription-error", {
    fileName: "demo.mov",
    jobId: 2,
    message: "Failed to extract audio: x. Make sure FFmpeg is installed.",
  });

  const today = page.getByRole("region", { name: "Today" });
  await expect(today).toContainText("Saved to History");
  await expect(today).toContainText(
    "Couldn’t extract the audio. Install FFmpeg, then drop it again."
  );
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("button", { name: "Clear finished" }).click();
  await expect(page.getByText("interview.m4a")).toHaveCount(0);
});

test("the title bar's file button opens History › Files", async ({ page }) => {
  await seedHistory(page, {});
  await openHistory(page, "dictate/record");

  await page.getByRole("button", { name: "File transcriptions" }).click();

  await expect(
    page.getByText("Drop audio or video to transcribe")
  ).toBeVisible();
});

test("deleting a dictation takes a second click", async ({ page }) => {
  await seedHistory(page, {
    get_history_entries: [dictation(7, "Remind me to call.", secondsAgo(30))],
  });
  await openHistory(page);

  const row = page.getByRole("listitem").filter({ hasText: "Remind me" });
  await row.hover();
  await row.getByRole("button", { name: "Delete" }).click();
  expect(await invokedCommands(page)).not.toContain("delete_history_entry");

  await row.getByRole("button", { name: "Click again to delete" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "delete_history_entry"))
    .toEqual(['{"id":7}']);
});

test("selecting a misheard word offers to add the right spelling to your words", async ({
  page,
}) => {
  await seedHistory(page, {
    get_history_entries: [
      dictation(3, "Monday at 10 so North wind can join.", secondsAgo(30)),
    ],
  });
  await openHistory(page);

  const text = page.getByText("Monday at 10 so North wind can join.");
  await text.evaluate((element) => {
    const node = element.firstChild;
    const content = node?.textContent ?? "";
    const start = content.indexOf("North wind");
    const range = document.createRange();
    range.setStart(node ?? element, start);
    range.setEnd(node ?? element, start + "North wind".length);
    window.getSelection()?.removeAllRanges();
    window.getSelection()?.addRange(range);
    element.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }));
  });

  const field = page.getByRole("textbox", {
    name: "Correct spelling of “North wind”",
  });
  await expect(field).toHaveValue("Northwind");
  await page.getByRole("button", { name: "Add to words" }).click();

  await expect
    .poll(() => invokedCommandPayloads(page, "update_custom_words"))
    .toEqual(['{"words":["Northwind"]}']);
});
