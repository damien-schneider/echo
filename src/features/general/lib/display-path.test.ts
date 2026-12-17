import { describe, expect, it } from "bun:test";
import {
  abbreviateHomePath,
  childPath,
} from "@/features/general/lib/display-path";

describe("home-relative paths", () => {
  it("shortens a macOS home folder to ~", () => {
    expect(
      abbreviateHomePath(
        "/Users/ada/Library/Application Support/com.damien-schneider.echo"
      )
    ).toBe("~/Library/Application Support/com.damien-schneider.echo");
  });

  it("shortens a Linux home folder to ~", () => {
    expect(abbreviateHomePath("/home/ada/.local/share/echo")).toBe(
      "~/.local/share/echo"
    );
  });

  it("leaves other paths as they are", () => {
    expect(abbreviateHomePath("C:\\Users\\ada\\AppData\\echo")).toBe(
      "C:\\Users\\ada\\AppData\\echo"
    );
    expect(abbreviateHomePath("/opt/echo")).toBe("/opt/echo");
  });
});

describe("child folders", () => {
  it("joins with the separator the parent already uses", () => {
    expect(childPath("/Users/ada/echo", "recordings")).toBe(
      "/Users/ada/echo/recordings"
    );
    expect(childPath("C:\\Users\\ada\\echo\\", "recordings")).toBe(
      "C:\\Users\\ada\\echo\\recordings"
    );
  });
});
