import residentGeometry from "@/features/overlay-controls/outline/resident-geometry.json" with {
  type: "json",
};

type ResidentGeometry = typeof residentGeometry;

interface Box {
  height: number;
  width: number;
  x: number;
  y: number;
}

interface Size {
  height: number;
  width: number;
}

// a resident hugs its anchor edge; the others centre on the free axis
const alignIsland = (box: Box, anchor: string, size: Size) => {
  const centeredX = box.x + (box.width - size.width) / 2;
  const centeredY = box.y + (box.height - size.height) / 2;
  if (anchor === "top") {
    return { ...size, x: centeredX, y: box.y };
  }
  if (anchor === "bottom") {
    return { ...size, x: centeredX, y: box.y + box.height - size.height };
  }
  if (anchor === "left") {
    return { ...size, x: box.x, y: centeredY };
  }
  return { ...size, x: box.x + box.width - size.width, y: centeredY };
};

interface ContentBoxOptions {
  hugged: string | null;
  inset: number;
  notchInset: number;
}

// a resident hangs from its edge: no inset on that side
const contentBoxIn = ({ hugged, inset, notchInset }: ContentBoxOptions) => {
  const edge = (anchor: string) => (hugged === anchor ? 0 : inset);
  const top = edge("top") + notchInset;
  return {
    height: window.innerHeight - top - edge("bottom"),
    width: window.innerWidth - edge("left") - edge("right"),
    x: edge("left"),
    y: top,
  };
};

interface Notch {
  centerOffset: number;
  topInset: number;
  width: number;
}

const notchBoxOf = (notch: Notch | null) =>
  notch
    ? {
        height: notch.topInset,
        width: notch.width,
        x: window.innerWidth / 2 + notch.centerOffset - notch.width / 2,
      }
    : null;

const helpers = { alignIsland, contentBoxIn, notchBoxOf };

// mirrors src-tauri/src/overlay/surface.rs, with the sizes both sides read from resident-geometry.json
const installOverlaySurface = (
  geometry: ResidentGeometry,
  { alignIsland: align, contentBoxIn: contentBox, notchBoxOf }: typeof helpers
) => {
  const state = window.__ECHO_TEST_STATE__;
  const isResident = (mode: string) => mode === "compact" || mode === "actions";
  // Transient surfaces are pinned to the notch bar, like overlay_placement_for_mode.
  const anchorFor = (mode: string) =>
    isResident(mode) ? state.overlayAnchor : "top";

  // mirrors resident_island_dimensions in surface.rs
  const residentSize = (mode: string) => {
    const { depth, length } = geometry.dock;
    const isSide = anchorFor(mode) === "left" || anchorFor(mode) === "right";
    if (isSide) {
      return { height: length, width: depth };
    }
    return mode === "compact"
      ? geometry.restingSliver
      : { height: depth, width: length };
  };

  const boxFor = (mode: string) =>
    contentBox({
      hugged: isResident(mode) ? anchorFor(mode) : null,
      inset: geometry.surfaceInset,
      notchInset:
        state.overlayNotch && anchorFor(mode) === "top"
          ? state.overlayNotch.topInset
          : 0,
    });

  state.buildOverlaySurface = (mode: string) =>
    state.overlayHidden
      ? null
      : {
          anchor: anchorFor(mode),
          island: isResident(mode)
            ? align(boxFor(mode), anchorFor(mode), residentSize(mode))
            : boxFor(mode),
          notch: notchBoxOf(state.overlayNotch),
          presentation: isResident(mode) ? "docked" : "bar",
          window: { x: 0, y: 0 },
        };

  // one channel per window, like the native side — neither hears the other's geometry
  state.surfaceEventFor = (mode: string) =>
    isResident(mode) ? "overlay-surface" : "overlay-notification-surface";
};

// ?overlayPlacement=top|bottom|none; the dock rests on the right otherwise.
const installSurfaceState = () => {
  const state = window.__ECHO_TEST_STATE__;
  const placement = new URLSearchParams(window.location.search).get(
    "overlayPlacement"
  );
  state.overlayAnchor =
    placement === "bottom" || placement === "top" ? placement : "right";
  state.overlayHidden = placement === "none";
  state.overlayMode = "compact";
  state.overlayNotch = null;
};

const installSurfaceEvents = () => {
  const state = window.__ECHO_TEST_STATE__;
  state.emitOverlaySurface = (mode: string) => {
    state.overlayMode = mode;
    const surface = state.buildOverlaySurface(mode);
    const event = state.surfaceEventFor(mode);
    for (const callback of state.eventListeners.get(event)?.values() ?? []) {
      callback({ event, id: 0, payload: surface });
    }
  };
};

// The harness runs each setup from its source text, so this one brings its helpers and size table with it.
export const setupOverlaySurface = {
  toString: () =>
    `() => {
      (${installSurfaceState.toString()})();
      (${installOverlaySurface.toString()})(${JSON.stringify(residentGeometry)}, { alignIsland: ${alignIsland.toString()}, contentBoxIn: ${contentBoxIn.toString()}, notchBoxOf: ${notchBoxOf.toString()} });
      (${installSurfaceEvents.toString()})();
    }`,
};
