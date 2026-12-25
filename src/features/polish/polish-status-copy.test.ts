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

describe("Polish status description", () => {
  test("a missing model is named by the one Rust offers", () => {
    expect(
      polishStatusDescription({ model: qwen, state: "not_downloaded" })
    ).toBe(
      `Polish rewrites your selection on ${thisDevice()}. It needs Qwen3 4B first.`
    );
  });

  test("without an offered model it says only what Polish does", () => {
    expect(polishStatusDescription({ state: "not_downloaded" })).toBe(
      `Polish rewrites your selection on ${thisDevice()}.`
    );
  });

  test("a ready model names the key the user bound", () => {
    expect(polishStatusDescription({ state: "ready" }, "⌥ 1")).toBe(
      "Select text, then press ⌥ 1."
    );
    expect(polishStatusDescription({ state: "ready" })).toBe(
      "Select text, then press the Polish key."
    );
  });

  test("other states keep their own line whatever the model", () => {
    expect(polishStatusDescription({ model: qwen, state: "repair" })).toBe(
      "Couldn’t start the language model. Choose Repair."
    );
  });
});
