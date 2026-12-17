import type { Settings } from "@/lib/types";

export type DockEdge = Settings["overlay_dock_edge"];
export type DockAlong = "start" | "center" | "end";

interface DockSetting {
  edge: DockEdge | undefined;
  offset: number | undefined;
}

const START_LIMIT = 1 / 3;
const END_LIMIT = 2 / 3;

/** Where the preview draws the island: its edge, and roughly where along it. */
export const islandPlacement = ({ edge, offset }: DockSetting) => {
  const position = offset ?? 0.5;
  let along: DockAlong = "center";
  if (position < START_LIMIT) {
    along = "start";
  } else if (position > END_LIMIT) {
    along = "end";
  }
  return { along, edge: edge ?? "right" };
};
