import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  mock,
  spyOn,
} from "bun:test";
import { toast } from "sonner";
import { reportFailure, tellOnFailure } from "@/lib/async/report-failure";

let shown: { description: unknown; title: string }[] = [];

beforeEach(() => {
  shown = [];
  spyOn(toast, "error").mockImplementation((title, options) => {
    shown.push({ description: options?.description, title: String(title) });
    return 0;
  });
});

afterEach(() => mock.restore());

describe("reporting a failed action", () => {
  it("says what failed and keeps the backend's reason as a muted detail", () => {
    reportFailure("delete the entry", "database is locked");

    expect(shown).toEqual([
      {
        description: "database is locked",
        title: "Couldn’t delete the entry. Try again.",
      },
    ]);
  });

  it("leaves the detail out when the backend gives no reason", () => {
    reportFailure("delete the entry", { code: 5 });

    expect(shown).toEqual([
      {
        description: undefined,
        title: "Couldn’t delete the entry. Try again.",
      },
    ]);
  });

  it("runs an action and reports only a failure", async () => {
    expect(await tellOnFailure(() => Promise.resolve(), "star the entry")).toBe(
      true
    );
    expect(
      await tellOnFailure(() => Promise.reject("gone"), "star the entry")
    ).toBe(false);
    expect(shown.map((toastShown) => toastShown.title)).toEqual([
      "Couldn’t star the entry. Try again.",
    ]);
  });
});
