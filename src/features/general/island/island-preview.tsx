import { DockedIsland } from "@/features/general/island/docked-island";
import {
  type DockAlong,
  type DockEdge,
  islandPlacement,
} from "@/features/general/island/island-placement";
import { shortcutKeyLabels } from "@/features/general/lib/shortcut-keys";
import { KeyCap } from "@/features/settings/key-cap";
import { MonoLabel } from "@/features/settings/mono-label";
import { getNormalizedOsPlatform } from "@/lib/os";
import { cn } from "@/lib/utils";
import { useSetting } from "@/stores/settings-store";

const SLOT_CLASSES = {
  bottom: "bottom-0 left-1/2 h-3 w-[120px] -translate-x-1/2 rounded-t-md",
  left: "top-1/2 left-0 h-[88px] w-3 -translate-y-1/2 rounded-r-md",
  right: "top-1/2 right-0 h-[88px] w-3 -translate-y-1/2 rounded-l-md",
  top: "top-0 left-1/2 h-3 w-[120px] -translate-x-1/2 rounded-b-md",
} as const satisfies Record<DockEdge, string>;

const EDGES = ["top", "right", "bottom", "left"] as const;

const DOCK_CLASSES = {
  bottom: "bottom-0",
  left: "left-0",
  right: "right-0",
  top: "top-0",
} as const satisfies Record<DockEdge, string>;

const ALONG_VERTICAL = {
  center: "top-1/2 -translate-y-1/2",
  end: "bottom-3",
  start: "top-3",
} as const satisfies Record<DockAlong, string>;

const ALONG_HORIZONTAL = {
  center: "left-1/2 -translate-x-1/2",
  end: "right-[12%]",
  start: "left-[12%]",
} as const satisfies Record<DockAlong, string>;

// Beside the Dictate button, on the screen side of the island.
const TIP_CLASSES = {
  bottom: "bottom-full left-[56px] mb-2.5 -translate-x-1/2",
  left: "top-[42px] left-full ml-2.5",
  right: "top-[42px] right-full mr-2.5",
  top: "top-full left-[56px] mt-2.5 -translate-x-1/2",
} as const satisfies Record<DockEdge, string>;

const WINDOW_CLASSES = {
  bottom: "top-[22px] left-6",
  left: "top-[34px] right-6",
  right: "top-[34px] left-6",
  top: "top-[60px] left-6",
} as const satisfies Record<DockEdge, string>;

const DOC_LINES = [
  "Ship the island fix before lunch",
  "Move the review to Monday at 10",
];

const DictateTip = ({ edge }: { edge: DockEdge }) => {
  const keys = shortcutKeyLabels(
    useSetting("bindings")?.transcribe?.current_binding,
    getNormalizedOsPlatform()
  );
  return (
    <div
      className={cn(
        "absolute flex h-7 items-center gap-2 whitespace-nowrap rounded-[14px] bg-(--e-raised-fill) px-2.5 shadow-[inset_0_1px_0_var(--e-edge),0_10px_24px_var(--e-shadow-1)]",
        TIP_CLASSES[edge]
      )}
    >
      <span className="font-medium text-[12px] text-e-fg-1">Dictate</span>
      {keys.length > 0 ? (
        <span className="flex gap-[3px]">
          {keys.map((key) => (
            <KeyCap key={key} size="sm" state="ghost">
              {key}
            </KeyCap>
          ))}
        </span>
      ) : null}
    </div>
  );
};

const AppWindow = ({ edge }: { edge: DockEdge }) => (
  <div
    className={cn(
      "absolute flex w-[240px] flex-col gap-[7px] px-4 py-3.5",
      WINDOW_CLASSES[edge]
    )}
  >
    <p className="font-semibold text-[12px] text-e-fg-1">Launch checklist</p>
    {DOC_LINES.map((line) => (
      <p className="text-[11px] text-e-fg-2" key={line}>
        {line}
      </p>
    ))}
    <p className="flex items-center gap-px text-[11px] text-e-fg-1">
      Send the Voxtral build to Léa
      <span className="h-[13px] w-[1.5px] bg-e-lit shadow-[0_0_5px_var(--e-glow-3)]" />
    </p>
  </div>
);

/** A small screen showing where the island sits, drawn from the dock setting. */
export function IslandPreview() {
  const isShown = (useSetting("overlay_position") ?? "edge") === "edge";
  const { along, edge } = islandPlacement({
    edge: useSetting("overlay_dock_edge"),
    offset: useSetting("overlay_dock_offset"),
  });
  const isHorizontal = edge === "top" || edge === "bottom";
  return (
    <figure
      aria-label={
        isShown ? `Island docked on the ${edge} edge` : "Island hidden"
      }
      className="relative h-[270px] overflow-hidden rounded-[28px] bg-linear-to-b from-50% from-e-surface to-e-surface-top shadow-[inset_0_1px_0_var(--e-edge),0_30px_60px_var(--e-shadow-3)]"
    >
      {EDGES.filter((slot) => !isShown || slot !== edge).map((slot) => (
        <span
          aria-hidden="true"
          className={cn("absolute bg-e-fill-2", SLOT_CLASSES[slot])}
          key={slot}
        />
      ))}
      <AppWindow edge={isShown ? edge : "right"} />
      {isShown ? (
        <div
          className={cn(
            "absolute",
            DOCK_CLASSES[edge],
            isHorizontal ? ALONG_HORIZONTAL[along] : ALONG_VERTICAL[along]
          )}
        >
          <DictateTip edge={edge} />
          <DockedIsland edge={edge} />
        </div>
      ) : (
        <MonoLabel
          className="absolute top-1/2 right-10 -translate-y-1/2"
          tone="faint"
        >
          Island hidden
        </MonoLabel>
      )}
    </figure>
  );
}
