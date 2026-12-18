import { beforeEach, describe, expect, it } from "bun:test";
import {
  badgeKey,
  initialNavigationState,
  useNavigationStore,
} from "@/features/navigation/navigation-store";

const store = () => useNavigationStore.getState();

beforeEach(() => {
  useNavigationStore.setState(initialNavigationState());
});

describe("the navigation store", () => {
  it("opens on Dictate with every tab on its first sub-page", () => {
    expect(store().tab).toBe("dictate");
    expect(store().pages.dictate).toBe("record");
    expect(store().pages.general).toBe("island");
    expect(store().pages.history).toBe("all");
  });

  it("remembers the sub-page of each tab when switching tabs", () => {
    store().openPage("general", "storage");
    store().openPage("dictate", "paste");
    store().openTab("general");

    expect(store().tab).toBe("general");
    expect(store().pages.general).toBe("storage");
    expect(store().pages.dictate).toBe("paste");
  });

  it("follows a destination naming a tab and a sub-page", () => {
    expect(store().openDestination("meetings/past")).toBe(true);

    expect(store().tab).toBe("meetings");
    expect(store().pages.meetings).toBe("past");
  });

  it("follows a destination naming only a tab without resetting its sub-page", () => {
    store().openPage("general", "privacy");
    store().openTab("dictate");

    expect(store().openDestination("general")).toBe(true);

    expect(store().tab).toBe("general");
    expect(store().pages.general).toBe("privacy");
  });

  it("ignores destinations it does not know", () => {
    for (const payload of ["models", "general/models", 42, null, "GENERAL"]) {
      expect(store().openDestination(payload)).toBe(false);
    }
    expect(store().tab).toBe("dictate");
  });

  it("shows and clears a badge on a rail item", () => {
    store().setRailBadge("history", "dictations", { count: 39 });
    store().setRailBadge("dictate", "paste", { alert: true });

    expect(store().badges[badgeKey("history", "dictations")]).toEqual({
      count: 39,
    });
    expect(store().badges[badgeKey("dictate", "paste")]).toEqual({
      alert: true,
    });

    store().setRailBadge("history", "dictations", null);

    expect(store().badges[badgeKey("history", "dictations")]).toBeUndefined();
  });
});
