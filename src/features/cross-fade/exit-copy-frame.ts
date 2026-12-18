interface PageBox {
  bottom: number;
  left: number;
  top: number;
  width: number;
}

interface ExitCopyFrameInput {
  /** Where the copy's layer is now, after the swap (viewport px). */
  layer: { left: number; top: number };
  /** Where the outgoing page was just before the swap (viewport px). */
  page: PageBox;
  viewportBottom: number;
}

/** Puts the copy back where the page was on screen; cut at the window's bottom so it never adds scroll. */
export const exitCopyFrame = ({
  layer,
  page,
  viewportBottom,
}: ExitCopyFrameInput) => ({
  height: Math.max(0, Math.min(page.bottom, viewportBottom) - page.top),
  width: page.width,
  x: page.left - layer.left,
  y: page.top - layer.top,
});

const DURATION = /^(-?[\d.]+)(ms|s)$/;

/** "200ms" or "0.2s" → 200; anything else (an unset token) → 0. */
export const parseCssDurationMs = (value: string) => {
  const match = DURATION.exec(value.trim());
  if (!match) {
    return 0;
  }
  const amount = Number(match[1]);
  return match[2] === "s" ? amount * 1000 : amount;
};
