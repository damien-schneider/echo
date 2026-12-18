import { emitTauriEvent, waitForTauriListener } from "@e2e/fixtures";
import type { Page } from "@playwright/test";

export const secondsAgo = (seconds: number) =>
  Math.floor(Date.now() / 1000) - seconds;

export const dictation = (id: number, text: string, timestamp: number) => ({
  file_name: `echo-${id}.wav`,
  id,
  post_process_prompt: null,
  post_processed_text: null,
  saved: false,
  timestamp,
  title: "Dictation",
  transcription_text: text,
});

export const seedHistory = (page: Page, responses: Record<string, unknown>) =>
  page.addInitScript((seeded) => {
    Object.assign(window.__ECHO_TEST_STATE__.invokeDefaults, {
      get_captures: [],
      get_history_entries: [],
      get_input_entries: [],
      ...seeded,
    });
  }, responses);

export const openHistory = async (page: Page, destination = "history/all") => {
  await page.goto("/");
  await waitForTauriListener(page, "open-settings-section");
  await emitTauriEvent(page, "open-settings-section", destination);
};

export const rail = (page: Page) =>
  page.getByRole("navigation", { name: "History pages" });
