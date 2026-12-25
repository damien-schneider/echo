import type { ResolvedValues } from "motion/react";
import { useState } from "react";
import {
  type IslandShape,
  initialShellReveal,
  outerShape,
  resolveShellReveal,
  retargetShellReveal,
  settleShellReveal,
} from "@/features/overlay-controls/reveal/shell-reveal";
import type { IslandSize } from "@/features/overlay-controls/runtime/overlay-surface";

interface ShellRevealOptions {
  contentKey: string;
  /// Where the shell starts — an entering island grows from its notch.
  origin: IslandSize | null;
  source: object | null;
  target: IslandSize | null;
}

const shellSizeOf = ({ height, width }: ResolvedValues): IslandSize | null =>
  typeof height === "number" && typeof width === "number"
    ? { height, width }
    : null;

/// Hides new content while the shell is still growing toward it, so its edge never cuts through it.
export const useShellReveal = ({
  contentKey,
  origin,
  source,
  target,
}: ShellRevealOptions) => {
  const [reveal, setReveal] = useState(() =>
    initialShellReveal({ key: contentKey, target: origin })
  );
  const current = retargetShellReveal(reveal, {
    key: contentKey,
    source,
    target,
  });
  if (current !== reveal) {
    setReveal(current);
  }
  return {
    isRevealed: !current.isReaching,
    onShellSettled: () => setReveal(settleShellReveal),
    onShellUpdate: (latest: ResolvedValues) => {
      const shell = shellSizeOf(latest);
      if (current.isReaching && shell) {
        setReveal((latestReveal) => resolveShellReveal(latestReveal, shell));
      }
    },
  };
};

interface ExitHold {
  key: string;
  shape: IslandShape | null;
}

interface ExitHoldOptions {
  /// Reduced motion swaps content without an exit to wait for.
  isEnabled: boolean;
  layerKey: string;
  measured: IslandShape | null;
}

/// While outgoing content fades, the shell keeps the larger of its shape and the incoming one.
export const useExitHold = ({
  isEnabled,
  layerKey,
  measured,
}: ExitHoldOptions) => {
  const [hold, setHold] = useState<ExitHold>({ key: layerKey, shape: null });
  if (hold.key !== layerKey) {
    setHold({
      key: layerKey,
      shape: isEnabled ? outerShape(hold.shape, measured) : null,
    });
  }
  return {
    onExitComplete: () => setHold((latest) => ({ ...latest, shape: null })),
    shape: outerShape(hold.shape, measured),
  };
};
