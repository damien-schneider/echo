import { describe, expect, it } from "bun:test";
import { useFixWordStore } from "@/features/history/fix-word/fix-word-store";

describe("fix word target", () => {
  it("starts with nothing selected and clears back to nothing", () => {
    expect(useFixWordStore.getState().target).toBeNull();
    useFixWordStore.setState({
      target: { entryKey: "dictation:1", span: { end: 9, start: 4 } },
    });
    useFixWordStore.getState().clear();
    expect(useFixWordStore.getState().target).toBeNull();
  });
});
