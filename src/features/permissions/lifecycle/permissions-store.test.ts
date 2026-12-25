import { beforeEach, describe, expect, it } from "bun:test";
import { usePermissionsStore } from "@/features/permissions/lifecycle/permissions-store";

beforeEach(() => {
  usePermissionsStore.setState({
    states: { accessibility: "checking", microphone: "checking" },
  });
});

describe("permission states", () => {
  it("starts both permissions as checking", () => {
    expect(usePermissionsStore.getState().states).toEqual({
      accessibility: "checking",
      microphone: "checking",
    });
  });

  it("updates one permission without touching the other", () => {
    usePermissionsStore.getState().update("microphone", "granted");
    expect(usePermissionsStore.getState().states).toEqual({
      accessibility: "checking",
      microphone: "granted",
    });
  });

  it("derives the next state from the current one", () => {
    const { update } = usePermissionsStore.getState();
    update("accessibility", "denied");
    update("accessibility", (current) =>
      current === "denied" ? "requesting" : current
    );
    expect(usePermissionsStore.getState().states.accessibility).toBe(
      "requesting"
    );
  });
});
