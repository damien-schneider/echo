import { describe, expect, it } from "bun:test";
import { permissionCopy } from "@/features/permissions/permission-copy";

const JARGON = / > |build|runs as/;

const microphone = (isDevelopment: boolean) =>
  permissionCopy({
    developmentNote:
      "In development the permission belongs to the app that launched Echo.",
    isDevelopment,
    name: "microphone",
    pane: "Microphone",
    purpose: "macOS asks once.",
  });

describe("permission banner copy", () => {
  it("asks in sentence case and names the System Settings pane with ›", () => {
    const copy = microphone(false);
    expect(copy.denied).toEqual({
      button: "Allow access",
      description: "macOS asks once.",
      title: "Echo needs microphone access",
    });
    expect(copy.request_error.description).toBe(
      "Turn on Echo in System Settings › Privacy & Security › Microphone, then try again."
    );
  });

  it("keeps development-build advice out of release builds", () => {
    expect(microphone(false).denied.description).not.toContain("development");
    expect(microphone(true).denied.description).toBe(
      "macOS asks once. In development the permission belongs to the app that launched Echo."
    );
  });

  it("uses no developer words or “>” paths in any state", () => {
    for (const { button, description, title } of Object.values(
      microphone(false)
    )) {
      const text = `${title} ${description} ${button}`;
      expect(text).not.toMatch(JARGON);
    }
  });
});
