import { describe, expect, test } from "bun:test";
import { noticeMessage } from "@/features/overlay-notification/message/island-notice";
import { noticeKeys } from "@/features/overlay-notification/message/presentation-fixtures";

const ENDS_A_SENTENCE = /\.$/;

describe("island notices", () => {
  test("a granted microphone names the dictation key the user set", () => {
    expect(noticeMessage({ code: "microphone_enabled" }, noticeKeys)).toEqual({
      glyph: "check",
      hint: "Press ⌥ Space again.",
      title: "Microphone enabled",
    });
  });

  test("an empty selection points back at the key that asked for it", () => {
    expect(noticeMessage({ code: "no_text_selected" }, noticeKeys).hint).toBe(
      "Select text, then press ⌥ 1 again."
    );
    expect(noticeMessage({ code: "no_text_to_save" }, noticeKeys).hint).toBe(
      "Select text, then tap Shift twice."
    );
  });

  test("where Echo can’t read a selection, Polish asks for copied text", () => {
    expect(
      noticeMessage(
        { code: "no_text_selected" },
        { ...noticeKeys, canReadSelections: false }
      )
    ).toEqual({
      glyph: null,
      hint: "Copy text, then press ⌥ 1 again.",
      title: "No text on the clipboard",
    });
  });

  test("a missing speech model names it and says why", () => {
    expect(
      noticeMessage(
        { code: "transcription_model_missing", model: "Medium" },
        noticeKeys
      )
    ).toEqual({
      glyph: "download",
      hint: "Dictation needs a speech model.",
      title: "Download the Medium model",
    });
  });

  test("a model notice without its name still reads as a sentence", () => {
    expect(
      noticeMessage({ code: "transcription_model_missing" }, noticeKeys).title
    ).toBe("Download the speech model");
  });

  test("an empty dictation is information, not a fault", () => {
    expect(noticeMessage({ code: "no_speech_kept" }, noticeKeys)).toEqual({
      glyph: "info",
      hint: "The audio is kept in History.",
      title: "No speech detected",
    });
    expect(
      noticeMessage({ code: "stopped_before_microphone" }, noticeKeys).glyph
    ).toBe("info");
  });

  test("no notice joins its halves with a dash", () => {
    const codes = [
      "file_transcription_running",
      "paste_not_permitted",
      "microphone_access_asked",
      "microphone_off",
      "no_sound_detected",
      "previous_dictation_settling",
      "transcription_model_downloading",
      "transcription_model_unknown",
    ] as const;
    for (const code of codes) {
      const { hint, title } = noticeMessage(
        { code, model: "Medium" },
        noticeKeys
      );
      expect(`${title} ${hint}`).not.toContain("—");
      expect(hint).toMatch(ENDS_A_SENTENCE);
    }
  });
});
