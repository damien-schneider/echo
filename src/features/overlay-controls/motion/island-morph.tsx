import {
  AnimatePresence,
  m,
  useIsPresent,
  useReducedMotion,
} from "motion/react";
import {
  type CSSProperties,
  type ReactNode,
  type Ref,
  useEffect,
  useEffectEvent,
} from "react";
import { useMeasuredIsland } from "@/features/overlay-controls/motion/island-measurement";
import type { IslandEntry } from "@/features/overlay-controls/motion/notch-entry";
import { useIslandLanding } from "@/features/overlay-controls/motion/use-island-landing";
import {
  islandMorphTarget,
  isResidentMode,
  morphFrame,
} from "@/features/overlay-controls/outline/island-morph-target";
import type { OverlayMode } from "@/features/overlay-controls/recording-overlay-state";
import type {
  OverlayAnchor,
  OverlaySurface,
} from "@/features/overlay-controls/runtime/overlay-surface";
import "@/features/overlay-controls/motion/island-morph.css";

// opacity and blur ride a curve, not a spring: an overshoot there flickers
const ISLAND_CONTENT_FADE = {
  duration: 0.2,
  ease: [0.22, 1, 0.36, 1],
} as const;

const ISLAND_CONTENT_MOTION = {
  animate: { filter: "blur(0px)", opacity: 1 },
  exit: {
    filter: "blur(3px)",
    opacity: 0,
    transition: { duration: 0.13, ease: [0.4, 0, 1, 1] },
  },
  initial: { filter: "blur(4px)", opacity: 0 },
} as const;

/// Rust pastes ~50 ms after the hide and holds the main thread that commits these frames; the shell waits it out.
const PASTE_STALL_SECONDS = 0.1;

const ISLAND_COLLAPSE = {
  delay: PASTE_STALL_SECONDS,
  duration: 0.5,
  ease: [0.645, 0.045, 0.355, 1],
} as const;

const ISLAND_FADE_OUT = {
  opacity: 0,
  transition: ISLAND_CONTENT_FADE,
} as const;

const islandExit = (entry: IslandEntry, reduceMotion: boolean): IslandEntry =>
  reduceMotion ? ISLAND_FADE_OUT : { ...entry, transition: ISLAND_COLLAPSE };

interface IslandContentLayerProps {
  anchor: OverlayAnchor;
  children: ReactNode;
  measurementRef: Ref<HTMLDivElement>;
}

// anchor on the layer, not the root — an exiting layer keeps the edge it entered against
const IslandContentLayer = ({
  anchor,
  children,
  measurementRef,
}: IslandContentLayerProps) => {
  const isPresent = useIsPresent();
  return (
    <m.div
      animate={ISLAND_CONTENT_MOTION.animate}
      aria-hidden={isPresent ? undefined : true}
      className="echo-island-morph-content"
      data-anchor={anchor}
      data-presence={isPresent ? "active" : "exiting"}
      exit={ISLAND_CONTENT_MOTION.exit}
      initial={ISLAND_CONTENT_MOTION.initial}
      ref={isPresent ? measurementRef : undefined}
      transition={ISLAND_CONTENT_FADE}
    >
      {children}
    </m.div>
  );
};

interface IslandMorphContentProps {
  anchor: OverlayAnchor;
  children: ReactNode;
  contentKey: string;
  measurementRef: Ref<HTMLDivElement>;
  mode: OverlayMode;
  reduceMotion: boolean;
}

const IslandMorphContent = ({
  anchor,
  children,
  contentKey,
  measurementRef,
  mode,
  reduceMotion,
}: IslandMorphContentProps) => {
  if (reduceMotion) {
    return (
      <div
        className="echo-island-morph-content"
        data-anchor={anchor}
        ref={measurementRef}
      >
        {children}
      </div>
    );
  }
  return (
    <AnimatePresence initial={false} mode="sync">
      <IslandContentLayer
        anchor={anchor}
        key={isResidentMode(mode) ? "resident" : contentKey}
        measurementRef={measurementRef}
      >
        {children}
      </IslandContentLayer>
    </AnimatePresence>
  );
};

interface ScreenOriginStyle extends CSSProperties {
  "--echo-window-x": string;
  "--echo-window-y": string;
}

interface NotchStripStyle extends CSSProperties {
  "--echo-island-corner": string;
  "--echo-island-notch-span": string;
  "--echo-island-notch-strip": string;
  "--echo-island-shoulder": string;
}

interface IslandMorphProps {
  children: ReactNode;
  contentKey: string;
  /// Rides the whole silhouette, cut-out strip included, under the content.
  edgeLight?: ReactNode;
  /// Only the notification has one — the HUD is already on screen and never enters.
  entry?: IslandEntry;
  /// A handoff teleports the window — the island lands with it instead of springing across.
  freezesLayout?: boolean;
  isDragging?: boolean;
  mode: OverlayMode;
  onMorphComplete: () => void;
  /// Docked HUD only — grows the settings lobe out of the panel's far end.
  revealsGear?: boolean;
  surface: OverlaySurface;
  zoneRef?: Ref<HTMLDivElement>;
}

// the canvas cancels the window origin, so growing the native window cannot drag the island along
export const IslandMorph = ({
  children,
  contentKey,
  edgeLight,
  entry,
  freezesLayout,
  isDragging,
  mode,
  onMorphComplete,
  revealsGear,
  surface,
  zoneRef,
}: IslandMorphProps) => {
  const reduceMotion = useReducedMotion() === true;
  const isPresent = useIsPresent();
  const { canvasOrigin, toCanvas, transition } = useIslandLanding({
    freezesLayout: freezesLayout === true,
    isDragging: isDragging === true,
    reduceMotion,
    surface,
  });
  const { measurement, measurementRef } = useMeasuredIsland();
  const { bridgesNotch, frame, hang, isMeasured, shoulder, strip } = morphFrame(
    {
      corners: measurement?.corners ?? null,
      mode,
      size: measurement?.size ?? null,
      surface,
    }
  );
  const notifyComplete = useEffectEvent(onMorphComplete);
  const reducedMotionKey = reduceMotion ? `${mode}:${contentKey}` : null;
  useEffect(() => {
    if (reducedMotionKey !== null) {
      notifyComplete();
    }
  }, [reducedMotionKey]);
  const screenOrigin: ScreenOriginStyle = {
    "--echo-window-x": `${-canvasOrigin.x}px`,
    "--echo-window-y": `${-canvasOrigin.y}px`,
  };
  // The flanks either side of the cut-out are the only part of the strip content may use.
  const notchStrip: NotchStripStyle = {
    "--echo-island-corner": `${hang?.corner ?? 0}px`,
    "--echo-island-notch-span": `${bridgesNotch ? (surface.notch?.width ?? 0) : 0}px`,
    "--echo-island-notch-strip": `${strip}px`,
    "--echo-island-shoulder": `${hang?.shoulder ?? 0}px`,
  };

  return (
    <div className="echo-island-screen" style={screenOrigin}>
      <m.div
        animate={islandMorphTarget({
          bridgesNotch,
          corners: measurement?.corners ?? null,
          frame: toCanvas(frame),
          hang,
          isDragging: isDragging === true,
          isMeasured,
          mode,
          revealsGear: revealsGear === true,
          shoulder,
          strip,
          surface,
        })}
        className="dark echo-island echo-island-morph"
        data-anchor={surface.anchor}
        data-component="echo-island-morph"
        data-content-key={contentKey}
        data-dragging={isDragging}
        data-hanging={hang !== null}
        data-mode={mode}
        data-notch-bridge={bridgesNotch}
        data-presence={isPresent ? "active" : "exiting"}
        data-presentation={surface.presentation}
        exit={entry && islandExit(entry, reduceMotion)}
        initial={entry ?? false}
        onAnimationComplete={onMorphComplete}
        ref={zoneRef}
        style={notchStrip}
        transition={transition}
      >
        {edgeLight}
        <div className="echo-island-morph-measure">
          <IslandMorphContent
            anchor={surface.anchor}
            contentKey={contentKey}
            measurementRef={measurementRef}
            mode={mode}
            reduceMotion={reduceMotion}
          >
            {children}
          </IslandMorphContent>
        </div>
      </m.div>
    </div>
  );
};
