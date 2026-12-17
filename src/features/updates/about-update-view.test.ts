import { describe, expect, it } from "bun:test";
import { aboutUpdateView } from "@/features/updates/about-update-view";
import {
  idleUpdateSnapshot,
  type UpdateSnapshot,
} from "@/features/updates/update-status";

const snapshot = (overrides: Partial<UpdateSnapshot> = {}): UpdateSnapshot => ({
  ...idleUpdateSnapshot,
  ...overrides,
});

describe("About window update status", () => {
  it("is up to date when the updater rests, and offers to check again", () => {
    expect(aboutUpdateView(snapshot())).toEqual({
      action: "check",
      actionLabel: "Check again",
      label: "Up to date",
      tone: "ok",
    });
  });

  it("names the new version and offers to install it", () => {
    expect(
      aboutUpdateView(snapshot({ phase: "available", version: "0.9.0" }))
    ).toEqual({
      action: "install",
      actionLabel: "Update",
      label: "Version 0.9.0 is ready",
      tone: "news",
    });
  });

  it("shows progress while it downloads, with nothing to press", () => {
    expect(
      aboutUpdateView(snapshot({ phase: "downloading", progress: 42 }))
    ).toEqual({
      action: null,
      actionLabel: null,
      label: "Downloading 42%",
      tone: "busy",
    });
    expect(aboutUpdateView(snapshot({ phase: "checking" })).label).toBe(
      "Checking…"
    );
  });

  it("explains a failure and retries the install when a version is known", () => {
    expect(
      aboutUpdateView(
        snapshot({ error: "No network.", phase: "error", version: "0.9.0" })
      )
    ).toEqual({
      action: "install",
      actionLabel: "Retry",
      label: "No network.",
      tone: "error",
    });
    expect(
      aboutUpdateView(snapshot({ error: "No network.", phase: "error" })).action
    ).toBe("check");
  });

  it("says when this build cannot update itself", () => {
    expect(aboutUpdateView(snapshot({ phase: "unsupported" }))).toEqual({
      action: null,
      actionLabel: null,
      label: "This build updates outside Echo",
      tone: "muted",
    });
  });
});
