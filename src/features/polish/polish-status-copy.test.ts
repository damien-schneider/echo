import { describe, expect, test } from "bun:test";
import { polishStatusDescription } from "@/features/polish/polish-status-copy";
import { thisDevice } from "@/lib/os";

const qwen = {
  download_size_mb: 2500,
  id: "qwen3-4b",
  name: "Qwen3 4B",
  supports_thinking: true,
  supports_voice_commands: true,
};

const READS_SELECTIONS = { canReadSelections: true };

describe("Polish status description", () => {
  test("a missing model is named by the one Rust offers", () => {
    expect(
      polishStatusDescription(
        { model: qwen, state: "not_downloaded" },
        READS_SELECTIONS
      )
    ).toBe(
      `Polish rewrites the text you select on ${thisDevice()}. It needs Qwen3 4B first.`
    );
  });

  test("where Echo can’t see a selection, the text is copied first", () => {
    const copies = { canReadSelections: false };

    expect(polishStatusDescription({ state: "not_downloaded" }, copies)).toBe(
      `Polish rewrites the text you copy on ${thisDevice()}.`
    );
    expect(polishStatusDescription({ state: "ready" }, copies)).toBe(
      "Copy text, open the island and click Polish."
    );
  });

  test("other states keep their own line whatever the model", () => {
    expect(
      polishStatusDescription(
        { model: qwen, state: "repair" },
        READS_SELECTIONS
      )
    ).toBe("Couldn’t start the language model. Choose Repair.");
  });
});
