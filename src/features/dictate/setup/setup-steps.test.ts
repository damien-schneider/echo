import { describe, expect, it } from "bun:test";
import {
  missingSetupSteps,
  permissionReadiness,
  timeLeftPhrase,
} from "@/features/dictate/setup/setup-steps";

describe("setup before the first dictation", () => {
  it("lists only what is known to be missing, in order", () => {
    expect(
      missingSetupSteps({
        accessibility: "missing",
        microphone: "missing",
        model: "unknown",
      })
    ).toEqual(["microphone", "accessibility"]);
    expect(
      missingSetupSteps({
        accessibility: "ready",
        microphone: "ready",
        model: "ready",
      })
    ).toEqual([]);
  });
});

describe("permission readiness", () => {
  it("is missing only while the person still has to grant access", () => {
    expect(permissionReadiness("granted")).toBe("ready");
    expect(permissionReadiness("denied")).toBe("missing");
    expect(permissionReadiness("verifying")).toBe("missing");
    expect(permissionReadiness("checking")).toBe("unknown");
    expect(permissionReadiness("check_error")).toBe("unknown");
    expect(permissionReadiness("request_error")).toBe("unknown");
  });
});

describe("download time left", () => {
  it("rounds to minutes", () => {
    expect(timeLeftPhrase(218, 4)).toBe("about a minute left");
    expect(timeLeftPhrase(600, 2)).toBe("about 5 minutes left");
    expect(timeLeftPhrase(10, 2)).toBe("less than a minute left");
  });

  it("says nothing before the speed is known", () => {
    expect(timeLeftPhrase(200, 0)).toBeNull();
  });
});
