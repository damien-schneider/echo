import {
  AnimatePresence,
  m,
  type ResolvedValues,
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
import type { RestingIsland } from "@/features/overlay-controls/resting/resting-box";
import { useRestingBox } from "@/features/overlay-controls/resting/use-resting-box";
import {
  useExitHold,
  useShellReveal,
} from "@/features/overlay-controls/reveal/use-shell-reveal";
import type {
  IslandSize,
  OverlayAnchor,
  OverlaySurface,
} from "@/features/overlay-controls/runtime/overlay-surface";
import "@/features/overlay-controls/motion/island-morph.css";

// mirrors motion.css: shown at --e-dur-2 ease-out, gone at --e-dur-1 ease-in
const EASE_OUT = [0.22, 1, 0.36, 1] as const;
const EASE_IN = [0.4, 0, 1, 1] as const;
const ISLAND_CONTENT_FADE = { duration: 0.2, ease: EASE_OUT } as const;
const CONTENT_HIDDEN = {
  filter: "blur(4px)",
  opacity: 0,
} as const;

// opacity and blur ride a curve, not a spring: an overshoot there flickers
const ISLAND_CONTENT_MOTION = {
  exit: {
    filter: "blur(3px)",
    opacity: 0,
    transition: { duration: 0.12, ease: EASE_IN },
  },
  hidden: CONTENT_HIDDEN,
  shown: {
    filter: "blur(0px)",
    opacity: 1,
    transition: ISLAND_CONTENT_FADE,
  },
  // the shell is still growing toward it: out of sight at once, so the edge never cuts through it
  waiting: { ...CONTENT_HIDDEN, transition: { duration: 0 } },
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
  isRevealed: boolean;
  measurementRef: Ref<HTMLDivElement>;
}

// anchor on the layer, not the root — an exiting layer keeps the edge it entered against
const IslandContentLayer = ({
  anchor,
  children,
  isRevealed,
  measurementRef,
}: IslandContentLayerProps) => {
  const isPresent = useIsPresent();
  return (
    <m.div
      animate={
        isRevealed ? ISLAND_CONTENT_MOTION.shown : ISLAND_CONTENT_MOTION.waiting
      }
      aria-hidden={isPresent ? undefined : true}
      className="echo-island-morph-content"
      data-anchor={anchor}
      data-presence={isPresent ? "active" : "exiting"}
      data-revealed={isRevealed}
      exit={ISLAND_CONTENT_MOTION.exit}
      initial={ISLAND_CONTENT_MOTION.hidden}
      ref={isPresent ? measurementRef : undefined}
    >
      {children}
    </m.div>
  );
};

const layerKeyOf = (mode: OverlayMode, contentKey: string) =>
  isResidentMode(mode) ? "resident" : contentKey;

interface IslandMorphContentProps extends IslandContentLayerProps {
  layerKey: string;
  onExitComplete: () => void;
  reduceMotion: boolean;
}

const IslandMorphContent = ({
  layerKey,
  onExitComplete,
  reduceMotion,
  ...layer
}: IslandMorphContentProps) => {
  if (reduceMotion) {
    return (
      <div
        className="echo-island-morph-content"
        data-anchor={layer.anchor}
        ref={layer.measurementRef}
      >
        {layer.children}
      </div>
    );
  }
  return (
    <AnimatePresence
      initial={false}
      mode="sync"
      onExitComplete={onExitComplete}
    >
      <IslandContentLayer key={layerKey} {...layer} />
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
  onRestingBoxChange?: (island: RestingIsland) => void;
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

const entrySize = (entry: IslandEntry | undefined): IslandSize | null =>
  typeof entry?.width === "number" && typeof entry.height === "number"
    ? { height: entry.height, width: entry.width }
    : null;

interface RevealKeyOptions {
  contentKey: string;
  frame: IslandSize;
  mode: OverlayMode;
}

// a resident keeps one layer, but the sliver and the toolbar are different faces: its box names the face
const revealKeyOf = ({ contentKey, frame, mode }: RevealKeyOptions) =>
  isResidentMode(mode)
    ? `${layerKeyOf(mode, contentKey)}:${frame.width}x${frame.height}`
    : contentKey;

type IslandMorphFrameOptions = Pick<
  IslandMorphProps,
  "contentKey" | "entry" | "mode" | "onRestingBoxChange" | "surface"
> & {
  isDragging: boolean;
  freezesLayout: boolean;
  reduceMotion: boolean;
};

// outgoing content holds the shell until it has faded; incoming content waits for the shell to reach it
const useIslandMorphFrame = ({
  contentKey,
  entry,
  mode,
  onRestingBoxChange,
  reduceMotion,
  surface,
  ...placement
}: IslandMorphFrameOptions) => {
  const landing = useIslandLanding({ ...placement, reduceMotion, surface });
  const { measurement, measurementRef } = useMeasuredIsland();
  const layerKey = layerKeyOf(mode, contentKey);
  const hold = useExitHold({
    isEnabled: !reduceMotion,
    layerKey,
    measured: measurement,
  });
  const corners = hold.shape?.corners ?? null;
  const shaped = morphFrame({
    corners,
    mode,
    size: hold.shape?.size ?? null,
    surface,
  });
  const reveal = useShellReveal({
    contentKey: revealKeyOf({ contentKey, frame: shaped.frame, mode }),
    origin: entrySize(entry),
    source: measurement?.source ?? null,
    target: shaped.isMeasured ? shaped.frame : null,
  });
  const followShell = useRestingBox({
    frame: shaped.isMeasured ? shaped.frame : null,
    onChange: onRestingBoxChange,
    surface,
    toCanvas: landing.toCanvas,
  });
  return {
    ...landing,
    ...shaped,
    corners,
    hold,
    layerKey,
    measurementRef,
    onShellUpdate: (latest: ResolvedValues) => {
      reveal.onShellUpdate(latest);
      followShell(latest);
    },
    reveal,
  };
};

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
  onRestingBoxChange,
  surface,
  zoneRef,
}: IslandMorphProps) => {
  const reduceMotion = useReducedMotion() === true;
  const isPresent = useIsPresent();
  const island = useIslandMorphFrame({
    contentKey,
    entry,
    freezesLayout: freezesLayout === true,
    isDragging: isDragging === true,
    mode,
    onRestingBoxChange,
    reduceMotion,
    surface,
  });
  useInstantCompletion(
    reduceMotion ? `${mode}:${contentKey}` : null,
    onMorphComplete
  );
  const screenOrigin: ScreenOriginStyle = {
    "--echo-window-x": `${-island.canvasOrigin.x}px`,
    "--echo-window-y": `${-island.canvasOrigin.y}px`,
  };

  return (
    <div className="echo-island-screen" style={screenOrigin}>
      <m.div
        animate={islandMorphTarget({
          ...island,
          frame: island.toCanvas(island.frame),
          isDragging: isDragging === true,
          mode,
          surface,
        })}
        className="dark echo-island echo-island-morph"
        data-anchor={surface.anchor}
        data-component="echo-island-morph"
        data-content-key={contentKey}
        data-dragging={isDragging}
        data-hanging={island.hang !== null}
        data-mode={mode}
        data-notch-bridge={island.bridgesNotch}
        data-presence={isPresent ? "active" : "exiting"}
        data-presentation={surface.presentation}
        exit={entry && islandExit(entry, reduceMotion)}
        initial={entry ?? false}
        onAnimationComplete={() => {
          island.reveal.onShellSettled();
          onMorphComplete();
        }}
        onUpdate={island.onShellUpdate}
        ref={zoneRef}
        style={notchStripStyle({
          bridgesNotch: island.bridgesNotch,
          hang: island.hang,
          notchWidth: surface.notch?.width ?? 0,
          strip: island.strip,
        })}
        transition={island.transition}
      >
        {edgeLight}
        <div className="echo-island-morph-measure">
          <IslandMorphContent
            anchor={surface.anchor}
            isRevealed={island.reveal.isRevealed}
            layerKey={island.layerKey}
            measurementRef={island.measurementRef}
            onExitComplete={island.hold.onExitComplete}
            reduceMotion={reduceMotion}
          >
            {children}
          </IslandMorphContent>
        </div>
      </m.div>
    </div>
  );
};
