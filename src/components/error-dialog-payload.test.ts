import { describe, expect, test } from "bun:test";
import { errorDialogContent } from "@/components/error-dialog-payload";

describe("errorDialogContent", () => {
  test("keeps the title, message and details Rust sends", () => {
    expect(
      errorDialogContent({
        details: "notes.txt",
        message: "Drop audio or video.",
        title: "Echo can’t open this file type",
      })
    ).toEqual({
      details: "notes.txt",
      message: "Drop audio or video.",
      title: "Echo can’t open this file type",
    });
  });

  test("gives a bare sentence a title", () => {
    expect(errorDialogContent("The file moved.")).toEqual({
      message: "The file moved.",
      title: "Echo hit a problem",
    });
  });

  test("never hands an object to React as text", () => {
    const content = errorDialogContent({ message: { not: "text" } });
    expect(typeof content.message).toBe("string");
    expect(content.title).toBe("Echo hit a problem");
    expect(content.details).toBeUndefined();
  });
});
