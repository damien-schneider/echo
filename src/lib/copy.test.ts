import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  clickAgainTo,
  couldnt,
  couldntLoad,
  couldntLoadTitle,
  DOWNLOAD_FAILED,
} from "@/lib/copy";

describe("shared copy", () => {
  it("words a failed action as two short sentences", () => {
    expect(couldnt("delete the entry")).toBe(
      "Couldn’t delete the entry. Try again."
    );
  });

  it("words a load failure for a Try again button", () => {
    expect(couldntLoad("your meetings")).toBe("Couldn’t load your meetings.");
  });

  it("titles a load failure panel without a closing period", () => {
    expect(couldntLoadTitle("your meetings")).toBe(
      "Couldn’t load your meetings"
    );
  });

  it("asks for a second click with the button's own verb", () => {
    expect(clickAgainTo("Remove")).toBe("Click again to remove");
    expect(clickAgainTo("Delete prompt")).toBe("Click again to delete");
    expect(clickAgainTo("Clear typed text")).toBe("Click again to clear");
  });

  it("says the same download failure as the backend", () => {
    const rust = readFileSync(
      join(import.meta.dir, "../../src-tauri/src/copy.rs"),
      "utf8"
    );
    expect(rust).toContain(`"${DOWNLOAD_FAILED}"`);
  });
});
