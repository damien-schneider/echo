import type { IslandCornerRadii } from "@/features/overlay-controls/motion/island-corners";
import type { IslandSize } from "@/features/overlay-controls/runtime/overlay-surface";

// every island keeps its content at least 6 px in from each edge: within 12 px the shell already holds it
const REVEAL_SLACK = 12;

export interface ShellReveal {
  isReaching: boolean;
  key: string;
  /// The layer the target was measured from; a new one is new content even under the same key.
  source: object | null;
  target: IslandSize | null;
}

interface RevealTarget {
  key: string;
  source: object | null;
  target: IslandSize | null;
}

export const initialShellReveal = ({
  key,
  target,
}: Pick<RevealTarget, "key" | "target">): ShellReveal => ({
  isReaching: false,
  key,
  source: null,
  target,
});

const sameSize = (a: IslandSize | null, b: IslandSize | null) =>
  a === b ||
  (a !== null && b !== null && a.width === b.width && a.height === b.height);

const outgrows = (next: IslandSize, previous: IslandSize) =>
  next.width > previous.width + REVEAL_SLACK ||
  next.height > previous.height + REVEAL_SLACK;

const shellHolds = (shell: IslandSize, target: IslandSize) =>
  shell.width >= target.width - REVEAL_SLACK &&
  shell.height >= target.height - REVEAL_SLACK;

/// New content that needs a bigger shell stays hidden until the shell holds it; the same content just grows.
export const retargetShellReveal = (
  reveal: ShellReveal,
  next: RevealTarget
): ShellReveal => {
  const isNewContent = next.key !== reveal.key || next.source !== reveal.source;
  if (next.target === null) {
    return isNewContent
      ? { ...reveal, key: next.key, source: next.source }
      : reveal;
  }
  if (!isNewContent && sameSize(next.target, reveal.target)) {
    return reveal;
  }
  const grows = reveal.target !== null && outgrows(next.target, reveal.target);
  return {
    isReaching: reveal.isReaching || (isNewContent && grows),
    key: next.key,
    source: next.source,
    target: next.target,
  };
};

export const resolveShellReveal = (
  reveal: ShellReveal,
  shell: IslandSize
): ShellReveal =>
  reveal.isReaching &&
  reveal.target !== null &&
  shellHolds(shell, reveal.target)
    ? { ...reveal, isReaching: false }
    : reveal;

export const settleShellReveal = (reveal: ShellReveal): ShellReveal =>
  reveal.isReaching ? { ...reveal, isReaching: false } : reveal;

export interface IslandShape {
  corners: IslandCornerRadii | null;
  size: IslandSize;
}

const fitsInside = (inner: IslandSize, outer: IslandSize) =>
  inner.width <= outer.width && inner.height <= outer.height;

/// Outgoing content keeps its shell until it has faded, so a shrink never folds over it.
export const outerShape = (
  held: IslandShape | null,
  incoming: IslandShape | null
): IslandShape | null => {
  if (held === null || incoming === null) {
    return incoming ?? held;
  }
  if (fitsInside(held.size, incoming.size)) {
    return incoming;
  }
  return {
    corners: held.corners,
    size: {
      height: Math.max(held.size.height, incoming.size.height),
      width: Math.max(held.size.width, incoming.size.width),
    },
  };
};
