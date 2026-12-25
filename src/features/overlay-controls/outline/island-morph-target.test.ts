import { describe, expect, it } from "bun:test";
import { dockSilhouettePath } from "@/features/overlay-controls/motion/dock-silhouette";
import { SQUARE_CORNERS } from "@/features/overlay-controls/motion/island-corners";
import {
  islandMorphTarget,
  isResidentMode,
  morphFrame,
} from "@/features/overlay-controls/outline/island-morph-target";
import type { OverlaySurface } from "@/features/overlay-controls/runtime/overlay-surface";

const flatBar = {
  anchor: "top",
  island: { height: 88, width: 326, x: 4, y: 36 },
  notch: null,
  presentation: "bar",
  window: { x: 589, y: 0 },
} as const satisfies OverlaySurface;

const notched = {
  ...flatBar,
  notch: { height: 32, width: 196, x: 69 },
} as const satisfies OverlaySurface;

const panelCorners = {
  borderBottomLeftRadius: 20,
  borderBottomRightRadius: 20,
  borderTopLeftRadius: 20,
  borderTopRightRadius: 20,
};

describe("island modes", () => {
  it("treats the pill and its actions as the resident dock", () => {
    expect(isResidentMode("compact")).toBe(true);
    expect(isResidentMode("actions")).toBe(true);
    expect(isResidentMode("recording")).toBe(false);
    expect(isResidentMode("chat")).toBe(false);
  });
});

describe("morph frame", () => {
  it("keeps the reserved box until a message has been measured", () => {
    const frame = morphFrame({
      corners: panelCorners,
      mode: "transcript",
      size: null,
      surface: flatBar,
    });
    expect(frame.isMeasured).toBe(false);
    expect(frame.hang).toBeNull();
    expect(frame.frame).toEqual({ height: 88, width: 326, x: 593, y: 36 });
  });

  it("sizes a measured message to its content, centred under the top edge", () => {
    const frame = morphFrame({
      corners: null,
      mode: "transcript",
      size: { height: 44, width: 200 },
      surface: flatBar,
    });
    expect(frame.isMeasured).toBe(true);
    expect(frame.frame.width).toBe(200);
    expect(frame.frame.height).toBe(44);
    expect(frame.frame.x + frame.frame.width / 2).toBe(593 + 326 / 2);
  });

  it("stretches a message up over the notch and hangs it from the edge", () => {
    const frame = morphFrame({
      corners: panelCorners,
      mode: "transcript",
      size: { height: 44, width: 200 },
      surface: notched,
    });
    expect(frame.bridgesNotch).toBe(true);
    expect(frame.strip).toBe(36);
    expect(frame.hang).not.toBeNull();
    expect(frame.frame.y).toBe(0);
  });

  it("leaves the resident dock below the notch, with its own outline", () => {
    const frame = morphFrame({
      corners: panelCorners,
      mode: "compact",
      size: { height: 44, width: 200 },
      surface: notched,
    });
    expect(frame.bridgesNotch).toBe(false);
    expect(frame.hang).toBeNull();
    expect(frame.isMeasured).toBe(true);
  });
});

describe("morph target", () => {
  const frame = { height: 44, width: 200, x: 10, y: 20 };
  const docked = {
    bridgesNotch: false,
    corners: null,
    frame,
    hang: null,
    isDragging: false,
    isMeasured: true,
    mode: "compact",
    outline: morphFrame({
      corners: null,
      mode: "compact",
      size: null,
      surface: flatBar,
    }).outline,
    strip: 0,
    surface: flatBar,
  } as const;

  it("moves the box to the measured frame and always draws a silhouette", () => {
    const target = islandMorphTarget(docked);
    expect(target).toMatchObject({ ...frame, ...SQUARE_CORNERS, scale: 1 });
    expect(target.clipPath).toStartWith("path(");
  });

  it("gathers a dragged dock into a disc without scaling it", () => {
    const target = islandMorphTarget({ ...docked, isDragging: true });
    expect(target.scale).toBe(1);
    expect(target.clipPath).toBe(
      dockSilhouettePath({
        ...docked.outline,
        anchor: "top",
        height: frame.height,
        isLifted: true,
        width: frame.width,
      })
    );
  });

  it("leaves an unmeasured box where it is", () => {
    const target = islandMorphTarget({ ...docked, isMeasured: false });
    expect(target).not.toHaveProperty("x");
    expect(target).not.toHaveProperty("width");
  });

  it("squares a hanging message's corners: its outline draws the curves", () => {
    const target = islandMorphTarget({
      ...docked,
      hang: { corner: 20, frame, shoulder: 10 },
      mode: "transcript",
    });
    expect(target).toMatchObject({ ...frame, ...SQUARE_CORNERS, scale: 1 });
  });
});
