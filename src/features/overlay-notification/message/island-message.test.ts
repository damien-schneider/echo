import { describe, expect, test } from "bun:test";
import { islandMessageFor } from "@/features/overlay-notification/message/island-message";

describe("island message", () => {
  test("a warning Rust joins with a dash reads as a title over a hint", () => {
    expect(
      islandMessageFor({
        text: "Microphone unavailable — check your input device",
        tone: "warning",
      })
    ).toEqual({
      glyph: "warning",
      hint: "Check your input device.",
      title: "Microphone unavailable",
    });
  });

  test("a finished command checks off on one line", () => {
    expect(islandMessageFor({ text: "Opened Safari", tone: "done" })).toEqual({
      glyph: "check",
      hint: null,
      title: "Opened Safari",
    });
  });

  test("a sentence pair splits at its full stop", () => {
    expect(
      islandMessageFor({
        text: "The island lost its connection. Reopen Echo and try again.",
        tone: "warning",
      })
    ).toEqual({
      glyph: "warning",
      hint: "Reopen Echo and try again.",
      title: "The island lost its connection",
    });
  });

  test("work in progress keeps its words and no glyph", () => {
    expect(islandMessageFor({ text: "Transcribing…", tone: "busy" })).toEqual({
      glyph: null,
      hint: null,
      title: "Transcribing…",
    });
  });
});
