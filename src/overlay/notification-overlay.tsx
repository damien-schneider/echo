import "@/overlay/recording-overlay.css";
import { invoke } from "@tauri-apps/api/core";
import { AnimatePresence } from "motion/react";
import { useEffect, useEffectEvent } from "react";
import { IslandMorph } from "@/features/overlay-controls/motion/island-morph";
import { notchEntry } from "@/features/overlay-controls/motion/notch-entry";
import type { RestingIsland } from "@/features/overlay-controls/resting/resting-box";
import { NOTIFICATION_INPUT_COMMAND } from "@/features/overlay-controls/runtime/overlay-windows";
import { useHoverZone } from "@/features/overlay-controls/runtime/use-hover-zone";
import { useNativeHover } from "@/features/overlay-controls/runtime/use-native-hover";
import { EdgeLight } from "@/features/overlay-notification/edge-light/edge-light";
import { NotificationSurface } from "@/features/overlay-notification/notification-surface";
import {
  NOTIFICATION_RELEASE_DELAY_MS,
  notificationWindowIsEmpty,
} from "@/features/overlay-notification/notification-window-release";
import { useNotificationController } from "@/features/overlay-notification/use-notification-controller";

const useReleaseEmptyWindow = (isEmpty: boolean, release: () => void) => {
  const releaseWindow = useEffectEvent(release);
  useEffect(() => {
    if (!isEmpty) {
      return;
    }
    const timer = setTimeout(releaseWindow, NOTIFICATION_RELEASE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [isEmpty]);
};

/// A window that is not told keeps taking every click, so a refusal costs the margins and nothing else.
const takeClicksOn = ({ box, origin }: RestingIsland) => {
  invoke(NOTIFICATION_INPUT_COMMAND, { island: box, origin }).catch(
    () => undefined
  );
};

/// Knows nothing about where the HUD sits — it only grows out of the notch and folds back in.
const NotificationOverlay = () => {
  const controller = useNotificationController();
  useNativeHover();
  const island = useHoverZone();
  const surface = controller.events.surface;
  const mode = controller.renderMode;
  useReleaseEmptyWindow(
    notificationWindowIsEmpty({
      hasSurface: surface !== null,
      isPreparing: controller.transitionPhase === "preparing",
      mode,
    }),
    controller.releaseWindow
  );

  return (
    <div
      className="recording-overlay-root"
      data-anchor={surface?.anchor ?? "top"}
      data-hardware-notch={Boolean(surface?.notch)}
      data-presentation={surface?.presentation ?? "bar"}
      data-state={mode ?? "idle"}
      data-surface="notification"
      data-transition-error={controller.transitionError ?? undefined}
    >
      <AnimatePresence onExitComplete={controller.releaseWindow}>
        {surface && mode ? (
          <IslandMorph
            contentKey={controller.contentKey}
            edgeLight={
              <EdgeLight edge={controller.edge} voice={controller.voice} />
            }
            entry={notchEntry(surface)}
            key="notification"
            mode={mode}
            onMorphComplete={controller.finishMorph}
            onRestingBoxChange={takeClicksOn}
            surface={surface}
            zoneRef={island.zoneRef}
          >
            <NotificationSurface
              controller={controller}
              isIslandHovered={island.isHovered}
              mode={mode}
            />
          </IslandMorph>
        ) : null}
      </AnimatePresence>
    </div>
  );
};

export default NotificationOverlay;
