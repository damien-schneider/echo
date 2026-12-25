import { cn } from "@ctrl-ui/react/lib/cn";
import { DotIcon } from "@echo/ui/dot-icon";
import type { DockEdge } from "@/features/general/island/island-placement";
import {
  DOCK_OUTLINE,
  dockSilhouette,
} from "@/features/overlay-controls/motion/dock-silhouette";
import { DOCK_SIZE } from "@/features/overlay-controls/outline/dock-size";

const ACTIONS = ["microphone", "chat", "wand", "gear"] as const;

// Spaced as resident-island.css spaces the real one.
const LAYOUTS = {
  horizontal: { action: "h-7 w-9", dock: "pl-5", grip: "h-9 w-5 rotate-90" },
  vertical: { action: "h-9 w-7", dock: "flex-col pt-5", grip: "h-5 w-9" },
} as const;

/// The real dock, drawn still with the pointer on Dictate; dark in both themes, like the island.
export function DockedIsland({ edge }: { edge: DockEdge }) {
  const orientation =
    edge === "left" || edge === "right" ? "vertical" : "horizontal";
  const size = DOCK_SIZE[orientation];
  const layout = LAYOUTS[orientation];
  return (
    <div aria-hidden="true" className="dark relative">
      <svg className="block fill-e-island" {...size}>
        <title>Island</title>
        <path d={dockSilhouette({ anchor: edge, ...size, ...DOCK_OUTLINE })} />
      </svg>
      <div className={cn("absolute inset-0 flex items-center", layout.dock)}>
        <span
          className={cn(
            "flex items-center justify-center text-e-fg-3",
            layout.grip
          )}
        >
          <DotIcon name="grip" size={14} />
        </span>
        {ACTIONS.map((glyph) => (
          <span
            className={cn(
              "flex shrink-0 items-center justify-center rounded-[14px]",
              glyph === "microphone"
                ? "bg-e-fill-2 text-e-fg-1"
                : "text-e-fg-2",
              layout.action
            )}
            key={glyph}
          >
            <DotIcon name={glyph} size={14} />
          </span>
        ))}
      </div>
    </div>
  );
}
