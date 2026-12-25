import { describe, expect, it } from "bun:test";
import {
  formatDownloadProgress,
  formatModelSize,
  megabytesFromBytes,
} from "@/lib/utils/format";

describe("model sizes", () => {
  it("switches to GB at a thousand MB, like the backend", () => {
    expect(formatModelSize(574)).toBe("574 MB");
    expect(formatModelSize(1080)).toBe("1.1 GB");
    expect(formatModelSize(12_400)).toBe("12 GB");
    expect(formatModelSize(47.5)).toBe("47.5 MB");
  });

  it("says when the size is unknown", () => {
    expect(formatModelSize(null)).toBe("Unknown size");
    expect(formatModelSize(0)).toBe("Unknown size");
  });

  it("converts backend bytes with the same decimal megabyte", () => {
    expect(megabytesFromBytes(356_000_000)).toBe(356);
  });
});

describe("download progress", () => {
  it("writes both amounts in the total's unit", () => {
    expect(formatDownloadProgress(356, 574)).toBe("356 / 574 MB");
    expect(formatDownloadProgress(1200, 3428)).toBe("1.2 / 3.4 GB");
    expect(formatDownloadProgress(472, 1080)).toBe("0.5 / 1.1 GB");
  });

  it("reads as a sentence where the copy is a sentence", () => {
    expect(formatDownloadProgress(356, 574, "sentence")).toBe("356 of 574 MB");
    expect(formatDownloadProgress(1200, 3428, "sentence")).toBe(
      "1.2 of 3.4 GB"
    );
  });

  it("pads the amount done to the total's width, so the spec keeps its width as it counts", () => {
    expect(formatDownloadProgress(19, 190)).toBe("\u200719 / 190 MB");
    expect(formatDownloadProgress(5, 574)).toBe("\u2007\u20075 / 574 MB");
    expect(formatDownloadProgress(500, 12_400)).toBe("\u20071 / 12 GB");
    expect(formatDownloadProgress(19, 190, "sentence")).toBe("19 of 190 MB");
  });

  it("never shows more done than the total", () => {
    expect(formatDownloadProgress(600, 574)).toBe("574 / 574 MB");
  });

  it("falls back to the amount done when the total is unknown", () => {
    expect(formatDownloadProgress(356, 0)).toBe("356 MB");
  });
});
