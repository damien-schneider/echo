import { DotIcon } from "@/components/ui/dot-icon";
import type { DockEdge } from "@/features/general/island/island-placement";
import {
  DOCK_OUTLINE,
  dockSilhouette,
} from "@/features/overlay-controls/motion/dock-silhouette";
import { cn } from "@/lib/utils";

const ACTIONS = ["microphone", "chat", "wand", "gear"] as const;

const SIDE_LAYOUT = {
  action: "h-9 w-7",
  dock: "h-[200px] w-10 flex-col pt-5",
  grip: "h-5 w-9",
  size: { height: 200, width: 40 },
} as const;

const LEVEL_LAYOUT = {
  action: "h-7 w-9",
  dock: "h-10 w-[200px] pl-5",
  grip: "h-9 w-5 rotate-90",
  size: { height: 40, width: 200 },
} as const;

/** The real dock, drawn still on one screen edge with the pointer on Dictate. */
export function DockedIsland({ edge }: { edge: DockEdge }) {
  const layout =
    edge === "left" || edge === "right" ? SIDE_LAYOUT : LEVEL_LAYOUT;
  return (
    <div
      aria-hidden="true"
      className={cn("dark relative flex items-center", layout.dock)}
    >
      <svg className="absolute inset-0 fill-e-island" {...layout.size}>
        <title>Island</title>
        <path
          d={dockSilhouette({ anchor: edge, ...layout.size, ...DOCK_OUTLINE })}
        />
      </svg>
      <span
        className={cn(
          "relative flex items-center justify-center text-e-fg-3",
          layout.grip
        )}
      >
        <DotIcon name="grip" size={14} />
      </span>
      {ACTIONS.map((glyph) => (
        <span
          className={cn(
            "relative flex shrink-0 items-center justify-center rounded-[14px]",
            glyph === "microphone" ? "bg-e-fill-2 text-e-fg-1" : "text-e-fg-2",
            layout.action
          )}
          key={glyph}
        >
          <DotIcon name={glyph} size={14} />
        </span>
      ))}
    </div>
  );
}
