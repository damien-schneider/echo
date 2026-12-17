import type { ReactNode } from "react";
import { LastDictationStrip } from "@/features/dictate/last-dictation/last-dictation-strip";
import { cn } from "@/lib/utils";

interface StagePanelProps {
  children: ReactNode;
  /** tight: facts right under the strip (Record, Paste); loose: example text (the others). */
  spacing: "tight" | "loose";
}

/** Head of every Dictate page: the last dictation, then what this stage does to it. */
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
