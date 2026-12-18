import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";
import { LastDictationStrip } from "@/features/dictate/last-dictation/last-dictation-strip";

/** Above the cross-fading body, so it stays put (and keeps playing) while the sub-page changes. */
export function StageStrip({ fades }: { fades: boolean }) {
  return (
    <div className={cn(fades && "e-fade-in")}>
      <LastDictationStrip />
    </div>
  );
}

interface StagePanelProps {
  children: ReactNode;
  /** tight: facts right under the strip (Record, Paste); loose: example text (the others). */
  spacing: "tight" | "loose";
}

// The gap below the strip lives in the swapped body, so the strip never moves when the spacing changes.
export function StagePanel({ children, spacing }: StagePanelProps) {
  return (
    <div
      className={cn(
        "flex flex-col",
        spacing === "tight" ? "gap-[18px] pt-[18px]" : "gap-7 pt-7"
      )}
    >
      {children}
    </div>
  );
}
