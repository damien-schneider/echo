import residentGeometry from "@/features/overlay-controls/outline/resident-geometry.json" with {
  type: "json",
};

type ResidentGeometry = typeof residentGeometry;

// mirrors src-tauri/src/overlay/surface.rs, with the sizes both sides read from resident-geometry.json
const installOverlaySurface = (geometry: ResidentGeometry) => {
  const state = window.__ECHO_TEST_STATE__;
  const INSET = geometry.surfaceInset;
  const params = new URLSearchParams(window.location.search);
  const placement = params.get("overlayPlacement");
  state.overlayAnchor =
    placement === "bottom" || placement === "top" ? placement : "right";
  state.overlayHidden = placement === "none";
  state.overlayMode = "compact";
  state.overlayNotch = null;

  const isResident = (mode: string) => mode === "compact" || mode === "actions";

  // Transient surfaces are pinned to the notch bar, like overlay_placement_for_mode.
  const anchorFor = (mode: string) =>
    isResident(mode) ? state.overlayAnchor : "top";
  const presentationFor = (mode: string) =>
    isResident(mode) ? "docked" : "bar";

  const isSideDocked = (mode: string) =>
    isResident(mode) &&
    (anchorFor(mode) === "left" || anchorFor(mode) === "right");

  // mirrors resident_island_dimensions in surface.rs
  const residentSize = (mode: string) => {
    if (isSideDocked(mode)) {
      return geometry.sideDock;
    }
    if (mode === "compact") {
      return geometry.restingSliver;
    }
    return geometry.hoverToolbar;
  };

  const notchInset = (mode: string) =>
    state.overlayNotch && anchorFor(mode) === "top"
      ? state.overlayNotch.topInset
      : 0;

  // a resident hangs from its edge: no inset on that side
  const contentBox = (mode: string) => {
    const edge = (anchor: string) =>
      isResident(mode) && anchorFor(mode) === anchor ? 0 : INSET;
    const top = edge("top") + notchInset(mode);
    return {
      height: window.innerHeight - top - edge("bottom"),
      width: window.innerWidth - edge("left") - edge("right"),
      x: edge("left"),
      y: top,
    };
  };

  const alignedIsland = (
    mode: string,
    size: { height: number; width: number }
  ) => {
    const box = contentBox(mode);
    const anchor = anchorFor(mode);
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

  const islandFor = (mode: string) => {
    if (isResident(mode)) {
      return alignedIsland(mode, residentSize(mode));
    }
    const box = contentBox(mode);
    return { height: box.height, width: box.width, x: box.x, y: box.y };
  };

  const notchBox = () => {
    const notch = state.overlayNotch;
    if (!notch) {
      return null;
    }
    return {
      height: notch.topInset,
      width: notch.width,
      x: window.innerWidth / 2 + notch.centerOffset - notch.width / 2,
    };
  };

  state.buildOverlaySurface = (mode: string) => {
    if (state.overlayHidden) {
      return null;
    }
    return {
      anchor: anchorFor(mode),
      island: islandFor(mode),
      notch: notchBox(),
      presentation: presentationFor(mode),
      window: { x: 0, y: 0 },
    };
  };

  // one channel per window, like the native side — neither hears the other's geometry
  state.surfaceEventFor = (mode: string) =>
    isResident(mode) ? "overlay-surface" : "overlay-notification-surface";

  state.emitOverlaySurface = (mode: string) => {
    state.overlayMode = mode;
    const surface = state.buildOverlaySurface(mode);
    const event = state.surfaceEventFor(mode);
    for (const callback of state.eventListeners.get(event)?.values() ?? []) {
      callback({ event, id: 0, payload: surface });
    }
  };
};

// The harness runs each setup from its source text, so this one brings the size table with it.
export const setupOverlaySurface = {
  toString: () =>
    `() => (${installOverlaySurface.toString()})(${JSON.stringify(residentGeometry)})`,
};
