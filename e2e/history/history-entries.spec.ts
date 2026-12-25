import { invokedCommandPayloads, test } from "@e2e/fixtures";
import { serveRecordings } from "@e2e/harness/recording";
import {
  dictation,
  openHistory,
  rail,
  secondsAgo,
  seedHistory,
} from "@e2e/history/history-seed";
import { expect } from "@playwright/test";

const typedEntry = (id: number, content: string) => ({
  app_bundle_id: null,
  app_name: "Notes",
  content,
  duration_ms: 1000,
  id,
  timestamp: secondsAgo(180 + id),
  window_title: null,
});

const capture = {
  app_name: "Safari",
  content: "Sortformer sorts speakers by arrival time.",
  id: 1,
  timestamp: secondsAgo(120),
};

test("Captures shows only captures and deletes one", async ({ page }) => {
  await seedHistory(page, {
    get_captures: [capture],
    get_history_entries: [dictation(1, "Ship it.", secondsAgo(60))],
    get_input_entries: [typedEntry(1, "Q1: custom prompts")],
  });
  await openHistory(page, "history/captures");

  const rows = page
    .getByRole("region", { name: "Today" })
    .getByRole("listitem");
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText("Sortformer sorts speakers");
  await rows.hover();
  await rows.getByRole("button", { name: "Delete" }).click();
  await rows
    .getByRole("button", { name: "Delete: click again to confirm" })
    .click();
  await expect
    .poll(() => invokedCommandPayloads(page, "delete_capture"))
    .toEqual(['{"id":1}']);
});

test("Clear typed text asks once more, then clears only typed text", async ({
  page,
}) => {
  await seedHistory(page, {
    get_input_entries: [
      typedEntry(1, "Q1: custom prompts"),
      typedEntry(2, "Dear Léa,"),
    ],
  });
  await openHistory(page, "history/typed");
  await expect(
    rail(page).getByRole("button", { name: "Typed", exact: true })
  ).toHaveAttribute("aria-current", "page");
  await expect(
    page.getByRole("region", { name: "Today" }).getByRole("listitem")
  ).toHaveCount(2);

  await page.getByRole("button", { name: "Clear typed text" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "clear_all_input_entries"))
    .toEqual([]);
  await page
    .getByRole("button", { name: "Clear typed text: click again to confirm" })
    .click();
  await expect
    .poll(() => invokedCommandPayloads(page, "clear_all_input_entries"))
    .toHaveLength(1);
});

test("starring a dictation saves it and shows it starred", async ({ page }) => {
  await seedHistory(page, {
    get_history_entries: [dictation(5, "Keep this one.", secondsAgo(30))],
  });
  await page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
    const respond = state.respond;
    state.respond = (command, args) => {
      const answer = respond(command, args);
      const entries = state.invokeDefaults.get_history_entries;
      if (command === "toggle_history_entry_saved" && Array.isArray(entries)) {
        state.invokeDefaults.get_history_entries = entries.map((entry) => ({
          ...entry,
          saved: !entry.saved,
        }));
        window.__ECHO_TEST__.emit("history-updated", null);
      }
      return answer;
    };
  });
  await openHistory(page);

  const row = page.getByRole("listitem").filter({ hasText: "Keep this one." });
  await row.hover();
  await row.getByRole("button", { name: "Star", exact: true }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "toggle_history_entry_saved"))
    .toEqual(['{"id":5}']);
  await expect(row.getByRole("button", { name: "Unstar" })).toBeAttached();
  await expect(row.getByRole("img", { name: "Starred" })).toBeVisible();
});

test("a dictation plays its recording and seeks from its waveform", async ({
  page,
}) => {
  await seedHistory(page, {
    get_history_entries: [dictation(9, "Play me back.", secondsAgo(30))],
  });
  await serveRecordings(page, 6);
  await openHistory(page);

  const row = page.getByRole("listitem").filter({ hasText: "Play me back." });
  await row.getByRole("button", { name: "Play recording" }).click();
  await expect(
    row.getByRole("button", { name: "Pause recording" })
  ).toBeVisible();

  const position = row.getByRole("slider", { name: "Playback position" });
  await expect(position).toBeVisible();
  await row.getByRole("button", { name: "Pause recording" }).click();
  await position.focus();
  await page.keyboard.press("ArrowRight");
  await expect(position).toHaveAttribute("aria-valuetext", "0:05 of 0:06");
});
