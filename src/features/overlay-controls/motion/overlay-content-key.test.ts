import { describe, expect, test } from "bun:test";
import { overlayContentKey } from "@/features/overlay-controls/recording-overlay-state";

const keyOf = (
  options: Partial<Parameters<typeof overlayContentKey>[0]> &
    Pick<Parameters<typeof overlayContentKey>[0], "mode" | "overlayState">
) => overlayContentKey({ hasWords: false, polishState: "ready", ...options });

describe("overlay content motion key", () => {
  test("animates the handle and action toolbar as distinct content", () => {
    expect(keyOf({ mode: "compact", overlayState: "recording" })).toBe(
      "compact"
    );
    expect(keyOf({ mode: "actions", overlayState: "recording" })).toBe(
      "actions"
    );
  });

  test("animates processing and result text without keying streaming words", () => {
    expect(keyOf({ mode: "recording", overlayState: "processing" })).toBe(
      "activity:processing"
    );
    expect(keyOf({ mode: "recording", overlayState: "tool" })).toBe(
      "activity:tool"
    );
  });

  test("keeps the listening pill one shell from preparing to recording", () => {
    expect(keyOf({ mode: "recording", overlayState: "preparing" })).toBe(
      keyOf({ mode: "recording", overlayState: "recording" })
    );
  });

  test("the first words open the live panel as new content", () => {
    expect(
      keyOf({ hasWords: true, mode: "recording", overlayState: "recording" })
    ).not.toBe(keyOf({ mode: "recording", overlayState: "recording" }));
  });

  test("keeps the words in one panel through release, so they never crossfade", () => {
    expect(
      keyOf({ hasWords: true, mode: "recording", overlayState: "transcribing" })
    ).toBe(
      keyOf({ hasWords: true, mode: "recording", overlayState: "recording" })
    );
  });

  test("a release with no words swaps the pill for its status line", () => {
    expect(keyOf({ mode: "recording", overlayState: "transcribing" })).not.toBe(
      keyOf({ mode: "recording", overlayState: "recording" })
    );
  });

  test("animates every Polish preparation phase inside the same panel", () => {
    expect(
      keyOf({
        mode: "panel",
        overlayState: "recording",
        polishState: "verifying",
      })
    ).toBe("panel:verifying");
    expect(
      keyOf({
        mode: "panel",
        overlayState: "recording",
        polishState: "loading",
      })
    ).toBe("panel:loading");
  });
});
