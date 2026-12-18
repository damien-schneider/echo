import { cn } from "@ctrl-ui/react/lib/cn";
import type { ReactNode } from "react";
import { LastDictationStrip } from "@/features/dictate/last-dictation/last-dictation-strip";

interface StagePanelProps {
  children: ReactNode;
  /** tight: facts right under the strip (Record, Paste); loose: example text (the others). */
  spacing: "tight" | "loose";
}

export function StagePanel({ children, spacing }: StagePanelProps) {
  return (
    <div
      className={cn(
        "flex flex-col",
        spacing === "tight" ? "gap-[18px]" : "gap-7"
      )}
    >
      <LastDictationStrip />
      {children}
    </div>
  );
}
