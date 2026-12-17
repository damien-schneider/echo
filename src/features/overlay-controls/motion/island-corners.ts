/// An unmeasured surface only has to stay inside the box it grows into.
const SURFACE_RADIUS = 10;

export interface IslandCornerRadii {
  borderBottomLeftRadius: number;
  borderBottomRightRadius: number;
  borderTopLeftRadius: number;
  borderTopRightRadius: number;
}

/// Radii are the corners the content root declares, already concentric with what it holds.
export type IslandShape = "surface" | IslandCornerRadii;

interface IslandCornerOptions {
  /// Band hanging below the cut-out — null when the island does not bridge the notch.
  bridgeBand: number | null;
  shape: IslandShape;
}

const uniformRadii = (radius: number): IslandCornerRadii => ({
  borderBottomLeftRadius: radius,
  borderBottomRightRadius: radius,
  borderTopLeftRadius: radius,
  borderTopRightRadius: radius,
});

/// A resident's silhouette draws every curve, so its box stays square under it.
export const SQUARE_CORNERS = uniformRadii(0);

export const islandCornerRadii = ({
  bridgeBand,
  shape,
}: IslandCornerOptions): IslandCornerRadii => {
  const radii = shape === "surface" ? uniformRadii(SURFACE_RADIUS) : shape;
  if (bridgeBand === null) {
    return radii;
  }
  return { ...radii, borderTopLeftRadius: 0, borderTopRightRadius: 0 };
};
