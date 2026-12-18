import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import type { MotionValue } from "motion/react";
import {
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
} from "react";
import { createPortal } from "react-dom";
import { IslandActions } from "@/features/overlay-controls/island-actions";
import residentGeometry from "@/features/overlay-controls/outline/resident-geometry.json";
import type { IslandActionState } from "@/features/overlay-controls/recording-overlay-state";
import type { IslandControlMotionPhase } from "@/features/overlay-controls/runtime/island-control-state";
import type {
  OverlayPresentation,
  OverlaySurface,
} from "@/features/overlay-controls/runtime/overlay-surface";
import type { EdgeDockDrag } from "@/features/overlay-controls/runtime/use-edge-dock-drag";
import type { ResidentHover } from "@/features/overlay-controls/runtime/use-resident-hover";
import "@/features/overlay-controls/resident-island.css";

type ResidentOrientation = "horizontal" | "vertical";

interface ResidentSizeStyle extends CSSProperties {
  "--echo-resident-height": string;
  "--echo-resident-width": string;
}

// From the size table Rust reads too.
const residentSize = (orientation: ResidentOrientation): ResidentSizeStyle => {
  const size =
    orientation === "vertical"
      ? residentGeometry.sideDock
      : residentGeometry.hoverToolbar;
  return {
    "--echo-resident-height": `${size.height}px`,
    "--echo-resident-width": `${size.width}px`,
  };
};

interface ActionPorts {
  actionState: IslandActionState;
  onChat: () => void;
  onOpenSettings: () => void;
  onPolish: () => void;
  onRecord: () => void;
  voice: MotionValue<number>;
}

const useResidentActionFocus = (isExpanded: boolean, onReveal: () => void) => {
  const actionsRef = useRef<HTMLDivElement>(null);
  const focusAfterReveal = useRef(false);
  useEffect(() => {
    if (!(isExpanded && focusAfterReveal.current)) {
      return;
    }
    actionsRef.current?.querySelector<HTMLButtonElement>("button")?.focus();
    focusAfterReveal.current = false;
  }, [isExpanded]);
  const revealForActivation = (event: MouseEvent<HTMLButtonElement>) => {
    focusAfterReveal.current = event.detail === 0;
    onReveal();
  };
  return { actionsRef, revealForActivation };
};

type TriggerSurface = Pick<OverlaySurface, "anchor" | "island">;

interface ResidentTriggerProps {
  motionPhase: IslandControlMotionPhase;
  onActivate: (event: MouseEvent<HTMLButtonElement>) => void;
  onPointerEnter: () => void;
  surface: TriggerSurface;
}

// the pointer pushed into the screen edge still lands on a handle hanging below the notch strip — mirrors surface_hover_box
const edgeReachingFrame = ({
  anchor,
  island,
}: TriggerSurface): CSSProperties => {
  if (anchor === "bottom") {
    return { bottom: 0, left: island.x, top: island.y, width: island.width };
  }
  if (anchor === "left") {
    return {
      height: island.height,
      left: 0,
      top: island.y,
      width: island.x + island.width,
    };
  }
  if (anchor === "right") {
    return { height: island.height, left: island.x, right: 0, top: island.y };
  }
  return {
    height: island.y + island.height,
    left: island.x,
    top: 0,
    width: island.width,
  };
};

const ResidentTrigger = ({
  motionPhase,
  onActivate,
  onPointerEnter,
  surface,
}: ResidentTriggerProps) =>
  createPortal(
    <Button
      aria-label="Open Echo actions"
      className="echo-island-handle-hitbox"
      data-motion={motionPhase}
      onClick={onActivate}
      onPointerEnter={onPointerEnter}
      style={edgeReachingFrame(surface)}
      title="Open Echo actions"
      type="button"
      variant="ghost"
    />,
    document.body
  );

interface DockGripProps {
  drag: EdgeDockDrag;
  isLive: boolean;
}

const DockGrip = ({ drag, isLive }: DockGripProps) => (
  <button
    aria-label="Move the island"
    className="echo-island-dock-grip"
    data-live={isLive}
    inert={isLive ? undefined : true}
    onKeyDown={drag.onGripKeyDown}
    onPointerDown={drag.onGripPointerDown}
    title="Move the island"
    type="button"
  >
    <DotIcon className="echo-island-dock-grip-icon" name="grip" size={14} />
  </button>
);

interface ResidentPanelProps extends ActionPorts {
  actionsRef: RefObject<HTMLDivElement | null>;
  drag: EdgeDockDrag;
  hasGrip: boolean;
  isHovered: boolean;
  isInteractive: boolean;
  isVisible: boolean;
  orientation: ResidentOrientation;
}

const ResidentPanel = ({
  actionsRef,
  drag,
  hasGrip,
  isInteractive,
  isVisible,
  orientation,
  ...actions
}: ResidentPanelProps) => (
  <div className="echo-island-resident-panel">
    {hasGrip ? (
      <DockGrip drag={drag} isLive={drag.isDragging || isVisible} />
    ) : null}
    <div
      aria-hidden={isInteractive ? undefined : true}
      className="echo-island-resident-actions"
      inert={isInteractive ? undefined : true}
      ref={actionsRef}
    >
      <IslandActions
        {...actions}
        isVisible={isVisible}
        orientation={orientation}
      />
    </div>
  </div>
);

interface ResidentFrameProps {
  children: ReactNode;
  hover: ResidentHover;
  onBodyPointerDown?: (event: PointerEvent<HTMLDivElement>) => void;
  orientation: ResidentOrientation;
  presentation: OverlayPresentation;
  residentRef: RefObject<HTMLDivElement | null>;
  showsActions: boolean;
}

const ResidentFrame = ({
  children,
  hover,
  onBodyPointerDown,
  orientation,
  presentation,
  residentRef,
  showsActions,
}: ResidentFrameProps) => (
  <div
    className="echo-island-resident"
    data-active={hover.isActive}
    data-draggable={onBodyPointerDown !== undefined}
    data-expanded={showsActions}
    data-orientation={orientation}
    data-presentation={presentation}
    onBlurCapture={hover.onBlurCapture}
    onFocusCapture={hover.onFocusCapture}
    onPointerDown={onBodyPointerDown}
    onPointerDownCapture={hover.onPointerDownCapture}
    onPointerEnter={hover.onPointerEnter}
    onPointerLeave={hover.onPointerLeave}
    ref={residentRef}
    style={residentSize(orientation)}
  >
    <span aria-hidden="true" className="echo-island-resident-shell" />
    {children}
  </div>
);

interface ResidentDockProps extends ActionPorts {
  actionsRef: RefObject<HTMLDivElement | null>;
  drag: EdgeDockDrag;
  hover: ResidentHover;
  isVisible: boolean;
  orientation: ResidentOrientation;
  presentation: OverlayPresentation;
  residentRef: RefObject<HTMLDivElement | null>;
  showsActions: boolean;
}

const ResidentDock = ({
  actionsRef,
  drag,
  hover,
  isVisible,
  orientation,
  presentation,
  residentRef,
  showsActions,
  ...actions
}: ResidentDockProps) => {
  // the lifted island keeps its face; it just stops taking clicks
  const isInteractive = isVisible && !drag.isDragging;
  const isDraggable = presentation === "docked";
  return (
    <ResidentFrame
      hover={hover}
      onBodyPointerDown={isDraggable ? drag.onBodyPointerDown : undefined}
      orientation={orientation}
      presentation={presentation}
      residentRef={residentRef}
      showsActions={showsActions}
    >
      <ResidentPanel
        {...actions}
        actionsRef={actionsRef}
        drag={drag}
        hasGrip={isDraggable}
        isHovered={hover.isActive}
        isInteractive={isInteractive}
        isVisible={isVisible}
        orientation={orientation}
      />
    </ResidentFrame>
  );
};

interface ResidentIslandProps
  extends Omit<
    ResidentDockProps,
    "actionsRef" | "isVisible" | "orientation" | "showsActions"
  > {
  isExpanded: boolean;
  isSideDocked: boolean;
  motionPhase: IslandControlMotionPhase;
  onReveal: () => void;
  trigger: TriggerSurface;
}

export const ResidentIsland = ({
  isExpanded,
  isSideDocked,
  motionPhase,
  onReveal,
  trigger,
  ...dock
}: ResidentIslandProps) => {
  const showsActions = isSideDocked || isExpanded;
  const { actionsRef, revealForActivation } = useResidentActionFocus(
    isExpanded,
    onReveal
  );
  return (
    <>
      {showsActions ? null : (
        <ResidentTrigger
          motionPhase={motionPhase}
          onActivate={revealForActivation}
          onPointerEnter={dock.hover.onTriggerPointerEnter}
          surface={trigger}
        />
      )}
      <ResidentDock
        {...dock}
        actionsRef={actionsRef}
        isVisible={isSideDocked || (isExpanded && motionPhase === "open")}
        orientation={isSideDocked ? "vertical" : "horizontal"}
        showsActions={showsActions}
      />
    </>
  );
};
