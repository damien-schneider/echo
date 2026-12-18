import { cn } from "@ctrl-ui/react/lib/cn";
import { KeyCombo } from "@echo/ui/key-cap";
import { DockedIsland } from "@/features/general/island/docked-island";
import {
  type DockAlong,
  type DockEdge,
  islandPlacement,
} from "@/features/general/island/island-placement";
import { MonoLabel } from "@/features/settings/mono-label";
import { useDictateKeys } from "@/features/shortcuts/use-dictate-keys";
import { useSetting, useSettingOrDefault } from "@/stores/settings-store";

const EDGES = ["top", "right", "bottom", "left"] as const;

const SLOT_CLASSES = {
  bottom: "bottom-0 left-1/2 h-[13px] w-[136px] -translate-x-1/2 rounded-t-md",
  left: "top-1/2 left-0 h-[100px] w-[13px] -translate-y-1/2 rounded-r-md",
  right: "top-1/2 right-0 h-[100px] w-[13px] -translate-y-1/2 rounded-l-md",
  top: "top-0 left-1/2 h-[13px] w-[136px] -translate-x-1/2 rounded-b-md",
} as const satisfies Record<DockEdge, string>;

// Each edge keeps its own island; the ones not in use wait just past their edge.
const DOCK_CLASSES = {
  bottom: "bottom-0",
  left: "left-0",
  right: "right-0",
  top: "top-0",
} as const satisfies Record<DockEdge, string>;

const AWAY_CLASSES = {
  bottom: "translate-y-16",
  left: "-translate-x-16",
  right: "translate-x-16",
  top: "-translate-y-16",
} as const satisfies Record<DockEdge, string>;

// Clear of the frame's 28 px corners, so no shoulder is cut by the rounding.
const ALONG_VERTICAL = {
  center: "top-[calc(50%-114px)]",
  end: "top-[calc(100%-258px)]",
  start: "top-[30px]",
} as const satisfies Record<DockAlong, string>;

const ALONG_HORIZONTAL = {
  center: "left-[calc(50%-114px)]",
  end: "left-[calc(88%-228px)]",
  start: "left-[12%]",
} as const satisfies Record<DockAlong, string>;

// Beside the lit Dictate button (its centre is 65 px along the island), on the screen side.
const TIP_CLASSES = {
  bottom: "bottom-[53px] left-[65px] -translate-x-1/2",
  left: "top-[51px] left-[53px]",
  right: "top-[51px] right-[53px]",
  top: "top-[53px] left-[65px] -translate-x-1/2",
} as const satisfies Record<DockEdge, string>;

const WINDOW_CLASSES = {
  bottom: "top-[22px] left-6",
  left: "top-[34px] left-[calc(100%-264px)]",
  right: "top-[34px] left-6",
  top: "top-[96px] left-6",
} as const satisfies Record<DockEdge, string>;

const MOVE = "duration-(--e-dur-3) ease-(--e-ease-out)";

// The negative spread fades the blur out inside the 28 px the scroll viewport leaves beside the column.
const SCREEN_CLASS =
  "relative h-[305px] overflow-hidden rounded-[28px] bg-linear-to-b from-50% from-e-surface to-e-surface-top shadow-[inset_0_1px_0_var(--e-edge),0_34px_56px_-24px_var(--e-shadow-3)]";

const DOC_LINES = [
  "Ship the island fix before lunch",
  "Move the review to Monday at 10",
];

// The keys sit 5 px from the end, as from the top and bottom, so the text insets match too.
const DictateTip = ({ edge }: { edge: DockEdge }) => (
  <div
    className={cn(
      "absolute flex h-7 items-center gap-2 whitespace-nowrap rounded-full bg-(--e-raised-fill) pr-[5px] pl-2.5 shadow-[inset_0_1px_0_var(--e-edge),0_10px_24px_var(--e-shadow-1)]",
      TIP_CLASSES[edge]
    )}
  >
    <span className="type-label font-medium text-e-fg-1">Dictate</span>
    <KeyCombo keys={useDictateKeys()} size="sm" state="ghost" />
  </div>
);

interface EdgeIslandProps {
  along: DockAlong;
  edge: DockEdge;
  isDocked: boolean;
}

const EdgeIsland = ({ along, edge, isDocked }: EdgeIslandProps) => {
  const isHorizontal = edge === "top" || edge === "bottom";
  return (
    <div
      aria-hidden="true"
      className={cn(
        "absolute transition-[top,left,translate,opacity,visibility]",
        MOVE,
        DOCK_CLASSES[edge],
        isHorizontal ? ALONG_HORIZONTAL[along] : ALONG_VERTICAL[along],
        !isDocked &&
          cn(
            "motion-reduce:translate-none invisible opacity-0 ease-(--e-ease-in)",
            AWAY_CLASSES[edge]
          )
      )}
    >
      <DockedIsland edge={edge} />
      <DictateTip edge={edge} />
    </div>
  );
};

const AppWindow = ({ edge }: { edge: DockEdge }) => (
  <div
    className={cn(
      "absolute flex w-[240px] flex-col gap-[7px] px-4 py-3.5 transition-[top,left]",
      MOVE,
      WINDOW_CLASSES[edge]
    )}
  >
    <p className="type-row-desc font-semibold text-e-fg-1">Launch checklist</p>
    {DOC_LINES.map((line) => (
      <p className="type-hint text-e-fg-2" key={line}>
        {line}
      </p>
    ))}
    <p className="type-hint flex items-center gap-px text-e-fg-1">
      Send the Voxtral build to Léa
      <span className="h-[13px] w-[1.5px] bg-e-lit shadow-[0_0_5px_var(--e-glow-3)]" />
    </p>
  </div>
);

export function IslandPreview() {
  const isShown = useSettingOrDefault("overlay_position") === "edge";
  const { along, edge } = islandPlacement({
    edge: useSetting("overlay_dock_edge"),
    offset: useSetting("overlay_dock_offset"),
  });
  return (
    <figure
      aria-label={
        isShown ? `Island docked on the ${edge} edge` : "Island hidden"
      }
      className={SCREEN_CLASS}
    >
      {EDGES.map((slot) => (
        <span
          aria-hidden="true"
          className={cn(
            "absolute bg-e-fill-2 transition-opacity",
            MOVE,
            SLOT_CLASSES[slot],
            isShown && slot === edge && "opacity-0"
          )}
          key={slot}
        />
      ))}
      <AppWindow edge={isShown ? edge : "right"} />
      {EDGES.map((slot) => (
        <EdgeIsland
          along={along}
          edge={slot}
          isDocked={isShown && slot === edge}
          key={slot}
        />
      ))}
      <span
        aria-hidden="true"
        className={cn(
          "absolute top-1/2 right-10 -translate-y-1/2 transition-opacity",
          MOVE,
          isShown && "opacity-0"
        )}
      >
        <MonoLabel tone="faint">Island hidden</MonoLabel>
      </span>
    </figure>
  );
}
