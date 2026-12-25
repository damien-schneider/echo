import residentGeometry from "@/features/overlay-controls/outline/resident-geometry.json";

const { depth, length } = residentGeometry.dock;

/// The opened dock with its shoulders: one object at every edge, only turned.
export const DOCK_SIZE = {
  horizontal: { height: depth, width: length },
  vertical: { height: length, width: depth },
} as const;
