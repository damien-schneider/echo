import { describe, expect, test } from "bun:test";
import {
  hangFromTopEdge,
  shoulderFor,
} from "@/features/overlay-controls/outline/island-hang";

describe("island hang", () => {
  test("a band flares 10 px, a panel 12, a notch flank 8 — the design's three shoulders", () => {
    expect(shoulderFor(20)).toBe(10);
    expect(shoulderFor(32)).toBe(12);
    expect(shoulderFor(28)).toBe(12);
    expect(shoulderFor(12)).toBe(8);
  });

  test("the island lifts to the screen edge and widens by a shoulder on each side", () => {
    expect(
      hangFromTopEdge({
        corner: 20,
        frame: { height: 44, width: 230, x: 225, y: 4 },
        origin: { x: 0, y: 0 },
      })
    ).toEqual({
      corner: 20,
      frame: { height: 44, width: 250, x: 215, y: 0 },
      shoulder: 10,
    });
  });

  test("a bridged frame already touches the edge and keeps its height", () => {
    const hang = hangFromTopEdge({
      corner: 32,
      frame: { height: 132, width: 584, x: 48, y: 100 },
      origin: { x: 20, y: 100 },
    });
    expect(hang.frame).toEqual({ height: 132, width: 608, x: 36, y: 100 });
  });

  test("shoulders shrink rather than leave the window", () => {
    const hang = hangFromTopEdge({
      corner: 32,
      frame: { height: 200, width: 676, x: 4, y: 4 },
      origin: { x: 0, y: 0 },
    });
    expect(hang.shoulder).toBe(4);
    expect(hang.frame.x).toBe(0);
  });
});
