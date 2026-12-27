import { describe, expect, it } from "bun:test";
import { microphoneCopy } from "@/features/permissions/microphone-permission";
import { permissionCopy } from "@/features/permissions/permission-copy";

const MAC_ONLY = /macOS|System Settings|asks|development/;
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

describe("microphone copy on Windows", () => {
  const windows = microphoneCopy({ isDevelopment: true, platform: "windows" });
  const words = Object.values(windows).map(
    ({ button, description, title }) => `${title} ${description} ${button}`
  );

  it("sends a refused person to the switch that governs Echo", () => {
    expect(windows.denied).toEqual({
      button: "Open Settings",
      description:
        "Turn on microphone access for desktop apps in Windows Settings.",
      title: "Echo needs microphone access",
    });
    expect(windows.verifying.description).toBe(
      "Turn on microphone access for desktop apps in Windows Settings › Privacy & security › Microphone. Echo notices the change on its own."
    );
  });

  it("never speaks of a Mac, nor of a permission only macOS gives per app", () => {
    for (const text of words) {
      expect(text).not.toMatch(MAC_ONLY);
    }
  });

  it("leaves the Mac's words as they were", () => {
    const mac = microphoneCopy({ isDevelopment: false, platform: "mac" });
    expect(mac.denied).toEqual({
      button: "Allow access",
      description:
        "macOS asks once. If you said no before, Echo opens System Settings instead.",
      title: "Echo needs microphone access",
    });
    expect(mac.requesting.description).toBe("macOS asks you to allow Echo.");
  });
});
