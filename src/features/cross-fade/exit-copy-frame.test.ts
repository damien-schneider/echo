import { describe, expect, it } from "bun:test";
import {
  exitCopyFrame,
  parseCssDurationMs,
} from "@/features/cross-fade/exit-copy-frame";

describe("exit copy frame", () => {
  it("stays where the page was on screen after the layer scrolled back to the top", () => {
    const frame = exitCopyFrame({
      layer: { left: 220, top: 96 },
      page: { bottom: 1100, left: 220, top: -304, width: 640 },
      viewportBottom: 700,
    });
    expect(frame).toEqual({ height: 1004, width: 640, x: 0, y: -400 });
  });

  it("keeps only what was on screen, so it never makes the page scroll", () => {
    const frame = exitCopyFrame({
      layer: { left: 0, top: 0 },
      page: { bottom: 2000, left: 0, top: 100, width: 300 },
      viewportBottom: 800,
    });
    expect(frame.height).toBe(700);
  });

  it("has no height when the page was off screen", () => {
    const frame = exitCopyFrame({
      layer: { left: 0, top: 0 },
      page: { bottom: 900, left: 0, top: 850, width: 300 },
      viewportBottom: 800,
    });
    expect(frame.height).toBe(0);
  });
});

describe("css durations", () => {
  it("reads milliseconds and seconds", () => {
    expect(parseCssDurationMs("200ms")).toBe(200);
    expect(parseCssDurationMs(" 0.32s")).toBe(320);
  });

  it("reads a missing or reduced-motion token as no motion", () => {
    expect(parseCssDurationMs("")).toBe(0);
    expect(parseCssDurationMs("0ms")).toBe(0);
  });
});
