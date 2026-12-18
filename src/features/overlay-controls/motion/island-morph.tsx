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

// new content waits a beat for the frame to start growing, so the edge reveals it instead of cutting it
const ISLAND_CONTENT_MOTION = {
  animate: {
    filter: "blur(0px)",
    opacity: 1,
    transition: { ...ISLAND_CONTENT_FADE, delay: 0.05 },
  },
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
  surface: OverlaySurface;
  zoneRef?: Ref<HTMLDivElement>;
}

// Reduced motion snaps without an animation to finish, so completion is announced per change.
const useInstantCompletion = (key: string | null, onComplete: () => void) => {
  const notifyComplete = useEffectEvent(onComplete);
  useEffect(() => {
    if (key !== null) {
      notifyComplete();
    }
  }, [key]);
};

interface NotchStripOptions {
  bridgesNotch: boolean;
  hang: ReturnType<typeof morphFrame>["hang"];
  notchWidth: number;
  strip: number;
}

// The flanks either side of the cut-out are the only part of the strip content may use.
const notchStripStyle = ({
  bridgesNotch,
  hang,
  notchWidth,
  strip,
}: NotchStripOptions): NotchStripStyle => ({
  "--echo-island-corner": `${hang?.corner ?? 0}px`,
  "--echo-island-notch-span": `${bridgesNotch ? notchWidth : 0}px`,
  "--echo-island-notch-strip": `${strip}px`,
  "--echo-island-shoulder": `${hang?.shoulder ?? 0}px`,
});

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
  const { bridgesNotch, frame, hang, isMeasured, outline, strip } = morphFrame({
    corners: measurement?.corners ?? null,
    mode,
    size: measurement?.size ?? null,
    surface,
  });
  useInstantCompletion(
    reduceMotion ? `${mode}:${contentKey}` : null,
    onMorphComplete
  );
  const screenOrigin: ScreenOriginStyle = {
    "--echo-window-x": `${-canvasOrigin.x}px`,
    "--echo-window-y": `${-canvasOrigin.y}px`,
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
          outline,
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
        style={notchStripStyle({
          bridgesNotch,
          hang,
          notchWidth: surface.notch?.width ?? 0,
          strip,
        })}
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
