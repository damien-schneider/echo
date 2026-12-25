import { describe, expect, it } from "bun:test";
import { parseSavedSettings } from "@/stores/settings/saved-settings";
import { SETTING_DEFAULTS } from "@/stores/settings/setting-defaults";

const transcribe = {
  current_binding: "option+space",
  default_binding: "option+space",
  description: "Start and stop dictation",
  id: "transcribe",
  name: "Transcribe",
};

const polish = {
  current_binding: "option+1",
  default_binding: "option+1",
  description: "Polish the selected text",
  id: "polish",
  name: "Polish",
};

describe("parseSavedSettings", () => {
  it("reads nothing from a missing or unreadable file", () => {
    expect(parseSavedSettings(null)).toBeNull();
    expect(parseSavedSettings(undefined)).toBeNull();
    expect(parseSavedSettings("settings")).toBeNull();
    expect(parseSavedSettings([transcribe])).toBeNull();
  });

  it("keeps every value a valid file holds", () => {
    const settings = parseSavedSettings({
      bindings: { transcribe },
      history_limit: 20,
      push_to_talk: true,
      selected_language: "fr",
    });

    expect(settings?.bindings).toEqual({ transcribe });
    expect(settings?.history_limit).toBe(20);
    expect(settings?.push_to_talk).toBe(true);
    expect(settings?.selected_language).toBe("fr");
  });

  it("fills the settings an older file never wrote with their defaults", () => {
    const settings = parseSavedSettings({ bindings: { transcribe } });

    expect(settings?.audio_feedback).toBe(SETTING_DEFAULTS.audio_feedback);
    expect(settings?.overlay_position).toBe(SETTING_DEFAULTS.overlay_position);
    expect(settings?.selected_language).toBe("auto");
    expect(settings?.transcription_model_size).toBe("medium");
  });

  it("puts a corrupt value back to its default and keeps the rest", () => {
    const settings = parseSavedSettings({
      bindings: { transcribe },
      history_limit: "twenty",
      overlay_dock_edge: "middle",
      push_to_talk: true,
      selected_language: 42,
    });

    expect(settings?.history_limit).toBe(SETTING_DEFAULTS.history_limit);
    expect(settings?.overlay_dock_edge).toBe(
      SETTING_DEFAULTS.overlay_dock_edge
    );
    expect(settings?.selected_language).toBe(
      SETTING_DEFAULTS.selected_language
    );
    expect(settings?.push_to_talk).toBe(true);
  });

  it("drops a shortcut it can't read and keeps the others", () => {
    const settings = parseSavedSettings({
      bindings: {
        polish,
        transcribe: { ...transcribe, current_binding: 42 },
      },
    });

    expect(settings?.bindings).toEqual({ polish });
  });

  it("starts with no shortcuts when the bindings are not a list of shortcuts", () => {
    expect(parseSavedSettings({ bindings: "option+space" })?.bindings).toEqual(
      {}
    );
  });
});
