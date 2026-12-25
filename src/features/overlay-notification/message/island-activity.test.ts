import { describe, expect, test } from "bun:test";
import { activityContentFor } from "@/features/overlay-notification/message/island-activity";
import { noticeKeys } from "@/features/overlay-notification/message/presentation-fixtures";

const base = {
  activityError: null,
  download: null,
  isVisible: true,
  keys: noticeKeys,
  notice: null,
  streamingText: "",
  text: "",
} as const;

describe("island activity content", () => {
  test("capture keeps the dictation band until words arrive, then runs them live", () => {
    expect(activityContentFor({ ...base, state: "recording" }).layout).toBe(
      "dictation"
    );
    expect(activityContentFor({ ...base, state: "preparing" }).layout).toBe(
      "dictation"
    );
    const live = activityContentFor({
      ...base,
      state: "transcribing",
      streamingText: "move the launch",
    });
    expect(live.layout).toBe("live");
    expect(live.message.title).toBe("move the launch");
  });

  test("work in progress is one quiet line; Polish carries its wand", () => {
    expect(
      activityContentFor({
        ...base,
        state: "transcribing",
        text: "Transcribing…",
      })
    ).toEqual({
      layout: "status",
      message: { glyph: null, hint: null, title: "Transcribing…" },
      progress: null,
    });
    expect(
      activityContentFor({ ...base, state: "processing", text: "Polishing…" })
        .message.glyph
    ).toBe("wand");
  });

  test("warnings and finished commands become two-line notices", () => {
    const warning = activityContentFor({
      ...base,
      state: "warning",
      text: "Microphone unavailable — check your input device",
    });
    expect(warning.layout).toBe("notice");
    expect(warning.message.hint).toBe("Check your input device.");
    expect(
      activityContentFor({ ...base, state: "tool", text: "Opened Safari" })
        .message.glyph
    ).toBe("check");
  });

  test("a background download shows its own bar with the figure beside it", () => {
    expect(
      activityContentFor({
        ...base,
        download: { model_id: "polish-qwen3-4b-instruct-2507", percentage: 42 },
        isVisible: false,
        state: "recording",
      })
    ).toEqual({
      layout: "progress",
      message: {
        glyph: null,
        hint: null,
        title: "Downloading the language model…",
      },
      progress: 42,
    });
  });

  test("a broken bridge outranks everything else", () => {
    expect(
      activityContentFor({
        ...base,
        activityError:
          "The island lost its connection. Reopen Echo and try again.",
        state: "recording",
      }).message.title
    ).toBe("The island lost its connection");
  });
});
