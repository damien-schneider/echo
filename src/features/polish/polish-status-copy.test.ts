import { describe, expect, test } from "bun:test";
import { polishStatusDescription } from "@/features/polish/polish-status-copy";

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
      "Polish rewrites your selection on this Mac. It needs Qwen3 4B first."
    );
  });

  test("without an offered model it says only what Polish does", () => {
    expect(polishStatusDescription({ state: "not_downloaded" })).toBe(
      "Polish rewrites your selection on this Mac."
    );
  });

  test("other states keep their own line whatever the model", () => {
    expect(polishStatusDescription({ model: qwen, state: "repair" })).toBe(
      "The local model or runtime could not be prepared."
    );
  });
});
