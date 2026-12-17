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

  test("known problems take the design's wording", () => {
    expect(
      islandMessageFor({
        text: "Allow microphone access in the dialog to dictate",
        tone: "warning",
      })
    ).toEqual({
      glyph: "microphone",
      hint: "Echo needs it to dictate.",
      title: "Allow microphone access in the dialog",
    });
    expect(
      islandMessageFor({
        text: "Allow Echo in Accessibility settings to paste — your text is on the clipboard",
        tone: "warning",
      })
    ).toEqual({
      glyph: "warning",
      hint: "Your text is on the clipboard.",
      title: "Allow Echo in Accessibility to paste",
    });
    expect(
      islandMessageFor({ text: "No text selected", tone: "warning" })
    ).toEqual({
      glyph: null,
      hint: "Select text, then press the shortcut again.",
      title: "No selected text was copied",
    });
  });

  test("a missing speech model names it and says why", () => {
    expect(
      islandMessageFor({
        text: "Download the Medium model to dictate",
        tone: "warning",
      })
    ).toEqual({
      glyph: "download",
      hint: "Dictation needs a speech model.",
      title: "Download the Medium model",
    });
  });

  test("an empty dictation is information, not a fault", () => {
    expect(
      islandMessageFor({
        text: "No speech detected — kept in History",
        tone: "warning",
      })
    ).toEqual({
      glyph: "info",
      hint: "The audio is kept in History.",
      title: "No speech detected",
    });
    expect(
      islandMessageFor({
        text: "Stopped before the microphone was ready",
        tone: "warning",
      })
    ).toEqual({
      glyph: "info",
      hint: "Nothing was recorded.",
      title: "Stopped before the microphone was ready",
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
        text: "Echo controls lost their connection. Reopen Echo and try again.",
        tone: "warning",
      })
    ).toEqual({
      glyph: "warning",
      hint: "Reopen Echo and try again.",
      title: "Echo controls lost their connection",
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
