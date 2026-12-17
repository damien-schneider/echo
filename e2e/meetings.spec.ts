import {
  emitTauriEvent,
  invokedCommandPayloads,
  test,
  waitForTauriListener,
} from "@e2e/fixtures";
import { openSettingsPage } from "@e2e/settings-navigation";
import { expect, type Page } from "@playwright/test";

const MINUTE_MS = 60_000;
const PAST_RAIL_ITEM = /^Past/;
const DESIGN_REVIEW_ENTRY = /^Design review: island v2/;
const YOUR_LINE = /^You · 0:21/i;
const CALL_LINE = /^Speaker 1 · 0:12/i;

const seedMeetings = (page: Page) =>
  page.addInitScript(() => {
    const today = new Date();
    today.setHours(9, 0, 0, 0);
    const startOfToday = Math.floor(today.getTime() / 1000);
    const meetings = [
      {
        duration_ms: 42 * 60_000 + 10_000,
        id: 4,
        start_time: startOfToday,
        status: "complete",
        title: "Design review: island v2",
      },
      {
        duration_ms: 28 * 60_000,
        id: 3,
        start_time: startOfToday - 86_400,
        status: "partial",
        title: "1:1 with Léa",
      },
      {
        duration_ms: 51 * 60_000,
        id: 2,
        start_time: startOfToday - 86_400 - 3600,
        status: "recorded",
        title: "Northwind onboarding call",
      },
    ];
    const segments = [
      {
        audio_source: "system",
        confidence: null,
        end_ms: 20_000,
        id: 1,
        meeting_id: 4,
        speaker_label: "Guest 1",
        start_ms: 12_000,
        text: "So the island stays docked at the top edge.",
      },
      {
        audio_source: "mic",
        confidence: null,
        end_ms: 30_000,
        id: 2,
        meeting_id: 4,
        speaker_label: "Speaker 1",
        start_ms: 21_000,
        text: "I'd ship that behind a flag on Monday.",
      },
    ];
    const state = window.__ECHO_TEST_STATE__;
    const respond = state.respond;
    state.respond = (command, args) => {
      const fallback = respond(command, args);
      const id =
        typeof args === "object" && args !== null && "id" in args
          ? args.id
          : null;
      switch (command) {
        case "list_meetings":
          return meetings;
        case "get_meeting":
          return {
            ...meetings.find((meeting) => meeting.id === id),
            summary: "## Decisions\n- Ship the docked island on Monday.",
          };
        case "get_meeting_segments":
          return segments;
        case "retranscribe_meeting":
          return "complete";
        case "start_meeting":
          return 9;
        default:
          return fallback;
      }
    };
  });

const openPast = async (page: Page) => {
  await page
    .getByRole("tablist", { name: "Sections" })
    .getByRole("tab", { name: "Meetings", exact: true })
    .click();
  await page
    .getByRole("navigation", { name: "Meetings pages" })
    .getByRole("button", { name: PAST_RAIL_ITEM })
    .click();
};

test("past meetings are grouped by day, each offering what it still needs", async ({
  page,
}) => {
  await seedMeetings(page);
  await page.goto("/?accessibility=granted");
  await openPast(page);

  const today = page.getByRole("region", { name: "Today", exact: true });
  const yesterday = page.getByRole("region", {
    name: "Yesterday",
    exact: true,
  });
  await expect(today.getByRole("article")).toHaveCount(1);
  await expect(yesterday.getByRole("article")).toHaveCount(2);
  await expect(
    today.getByRole("article", { name: "Design review: island v2" })
  ).toContainText("42 min");

  const partial = yesterday.getByRole("article", { name: "1:1 with Léa" });
  await expect(partial).toContainText("Partial");
  await partial.getByRole("button", { name: "Retranscribe" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "retranscribe_meeting"))
    .toEqual(['{"meetingId":3}']);

  await expect(
    yesterday.getByRole("article", { name: "Northwind onboarding call" })
  ).toContainText("Not transcribed");
  await expect(
    page.getByRole("navigation", { name: "Meetings pages" })
  ).toContainText("3");
});

test("a past meeting opens with its summary and a transcript to play from", async ({
  page,
}) => {
  await seedMeetings(page);
  await page.goto("/?accessibility=granted");
  await openPast(page);

  await page
    .getByRole("article", { name: "Design review: island v2" })
    .getByRole("button", { name: DESIGN_REVIEW_ENTRY })
    .click();
  const detail = page.getByRole("article", {
    name: "Design review: island v2",
  });
  await expect(detail).toContainText("2 speakers");
  await expect(detail).toContainText("Ship the docked island on Monday.");
  await expect(detail.getByRole("button", { name: YOUR_LINE })).toBeVisible();
  await expect(detail.getByRole("button", { name: CALL_LINE })).toBeVisible();

  await page.getByRole("button", { name: "Back to past meetings" }).click();
  await expect(page.getByRole("region", { name: "Today" })).toBeVisible();
});

test("a meeting starts from Live and shows while it records", async ({
  page,
}) => {
  await seedMeetings(page);
  await page.goto("/?accessibility=granted");
  await waitForTauriListener(page, "meeting-active");
  await openSettingsPage(page, "Meetings", "Live");

  await page.getByRole("textbox", { name: "Meeting title" }).fill("Standup");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "start_meeting"))
    .toEqual(['{"title":"Standup"}']);

  await emitTauriEvent(page, "meeting-active", {
    meeting_id: 9,
    start_time: Math.floor(Date.now() / 1000) - 5 * 60,
    state: "recording",
  });
  await emitTauriEvent(page, "meeting-streaming-final", {
    end_ms: MINUTE_MS + 4000,
    meeting_id: 9,
    source: "system",
    start_ms: MINUTE_MS,
    text: "Can you hear me?",
  });
  const live = page.getByRole("region", { name: "Live meeting" });
  await expect(live).toContainText("Recording");
  await expect(live).toContainText("Speaker · 1:00");
  await expect(live.getByRole("timer")).toContainText("5:0");

  await live.getByRole("button", { name: "Stop and transcribe" }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "stop_meeting"))
    .toHaveLength(1);
});

test("meeting settings say what Echo records and which models it uses", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Meetings", "Settings");

  await expect(
    page.getByRole("region", { name: "What Echo records" })
  ).toBeVisible();
  await page.getByRole("switch", { name: "Call audio" }).click();
  await expect
    .poll(() =>
      invokedCommandPayloads(page, "change_meeting_system_audio_setting")
    )
    .toHaveLength(1);

  const models = page.getByRole("region", { name: "Meeting models" });
  await expect(models).toContainText("Sortformer · 470 MB");
  await models.getByRole("button", { name: "Download", exact: true }).click();
  await expect
    .poll(() => invokedCommandPayloads(page, "download_meeting_model"))
    .toHaveLength(1);
});

test("speaker detection can be deleted from meeting settings", async ({
  page,
}) => {
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Meetings", "Settings");
  const models = page.getByRole("region", { name: "Meeting models" });

  await models
    .getByRole("button", { name: "Delete Speaker detection" })
    .click();
  await models
    .getByRole("button", {
      name: "Delete Speaker detection: click again to confirm",
    })
    .click();
  await expect
    .poll(() => invokedCommandPayloads(page, "delete_model"))
    .toEqual(['{"modelId":"diarization-sortformer"}']);
});

test("Voxtral says this computer cannot run it instead of offering it", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const state = window.__ECHO_TEST_STATE__;
    const respond = state.respond;
    state.respond = (command, args) =>
      command === "get_meeting_model_status"
        ? {
            download_size_mb: 2831,
            downloaded: false,
            downloading: false,
            partial_download_mb: null,
            supported: false,
          }
        : respond(command, args);
  });
  await page.goto("/?accessibility=granted");
  await openSettingsPage(page, "Meetings", "Settings");
  const models = page.getByRole("region", { name: "Meeting models" });

  await expect(models).toContainText(
    "Needs an Apple Silicon Mac with 16 GB of memory."
  );
  await expect(models).toContainText("Not on this");
  await expect(
    models.getByRole("button", { name: "Download", exact: true })
  ).toHaveCount(0);
});
