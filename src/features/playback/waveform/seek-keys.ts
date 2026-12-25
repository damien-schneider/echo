const KEY_STEP_SECONDS = 5;

interface SeekPosition {
  duration: number;
  position: number;
}

/** Where a key moves the playhead, in seconds; null for keys the slider leaves alone. */
export const seekTargetForKey = (
  key: string,
  { duration, position }: SeekPosition
): number | null => {
  const targets: Record<string, number> = {
    ArrowLeft: position - KEY_STEP_SECONDS,
    ArrowRight: position + KEY_STEP_SECONDS,
    End: duration,
    Home: 0,
  };
  const target = targets[key];
  return target === undefined ? null : Math.min(duration, Math.max(0, target));
};

/** Fraction (0–1) of a box at a pointer's x. */
export const fractionAcross = (
  clientX: number,
  box: { left: number; width: number }
) =>
  box.width > 0
    ? Math.min(1, Math.max(0, (clientX - box.left) / box.width))
    : 0;
