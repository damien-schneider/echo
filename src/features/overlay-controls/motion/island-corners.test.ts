import { describe, expect, test } from "bun:test";
import {
  type IslandCornerRadii,
  islandCornerRadii,
} from "@/features/overlay-controls/motion/island-corners";

const chatCorners: IslandCornerRadii = {
  borderBottomLeftRadius: 37,
  borderBottomRightRadius: 37,
  borderTopLeftRadius: 28,
  borderTopRightRadius: 28,
};

describe("island corner radii", () => {
  test("a floating island wears its content's corners, so what sits in them stays concentric", () => {
    expect(islandCornerRadii({ bridgeBand: null, shape: chatCorners })).toEqual(
      chatCorners
    );
  });

  test("a bridged island hangs square under the cut-out and keeps its content's bottom curve", () => {
    expect(islandCornerRadii({ bridgeBand: 700, shape: chatCorners })).toEqual({
      borderBottomLeftRadius: 37,
      borderBottomRightRadius: 37,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
    });
  });

  test("an unmeasured surface rounds gently inside its box", () => {
    expect(
      islandCornerRadii({ bridgeBand: null, shape: "surface" })
        .borderBottomLeftRadius
    ).toBe(10);
  });
});
