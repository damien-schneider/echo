import { describe, expect, test } from "bun:test";
import { withKeyIds } from "@echo/ui/key-cap";

describe("withKeyIds", () => {
  test("repeated caps get distinct ids in press order", () => {
    expect(withKeyIds(["⇧", "⇧"]).map(({ id }) => id)).toEqual(["⇧-0", "⇧-1"]);
  });

  test("labels keep their order", () => {
    expect(withKeyIds(["⌥", "Space"]).map(({ label }) => label)).toEqual([
      "⌥",
      "Space",
    ]);
  });
});
