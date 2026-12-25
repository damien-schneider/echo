import type { Page } from "@playwright/test";

const startOfToday = () => {
  const today = new Date();
  today.setHours(9, 0, 0, 0);
  return Math.floor(today.getTime() / 1000);
};

const pastMeetings = (today: number) => [
  {
    duration_ms: 42 * 60_000 + 10_000,
    id: 4,
    start_time: today,
    status: "complete",
    title: "Design review: island v2",
  },
  {
    duration_ms: 28 * 60_000,
    id: 3,
    start_time: today - 86_400,
    status: "partial",
    title: "1:1 with Léa",
  },
  {
    duration_ms: 51 * 60_000,
    id: 2,
    start_time: today - 86_400 - 3600,
    status: "recorded",
    title: "Northwind onboarding call",
  },
];

const SEGMENTS = [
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

const ANSWERS: Record<string, unknown> = {
  export_meeting: "Speaker 1: I'd ship that behind a flag on Monday.",
  local_summary_char_budget: 4000,
  retranscribe_meeting: "complete",
  start_meeting: 9,
  summarize_text_local: "## Decisions\n- Ship the docked island on Tuesday.",
};

export const seedMeetings = (page: Page) =>
  page.addInitScript(
    ({ answers, meetings, segments }) => {
      let summary = "## Decisions\n- Ship the docked island on Monday.";
      const state = window.__ECHO_TEST_STATE__;
      const respond = state.respond;
      const argument = (args: unknown, key: string) =>
        typeof args === "object" && args !== null && key in args
          ? Reflect.get(args, key)
          : null;
      state.respond = (command, args) => {
        const fallback = respond(command, args);
        if (command in answers) {
          return answers[command];
        }
        switch (command) {
          case "list_meetings":
            return meetings;
          case "get_meeting":
            return {
              ...meetings.find(({ id }) => id === argument(args, "id")),
              summary,
            };
          case "get_meeting_segments":
            return segments;
          case "get_meeting_transcript_for_summary":
            return segments.map((line) => line.text).join("\n");
          case "save_meeting_summary":
            summary = String(argument(args, "summary") ?? summary);
            return null;
          default:
            return fallback;
        }
      };
    },
    {
      answers: ANSWERS,
      meetings: pastMeetings(startOfToday()),
      segments: SEGMENTS,
    }
  );
