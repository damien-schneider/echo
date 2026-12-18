import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Toaster } from "sonner";
import { z } from "zod";
import "@/app.css";
import { DotIcon } from "@echo/ui/dot-icon";
import { ErrorDialog } from "@/components/error-dialog";
import { Onboarding } from "@/components/onboarding/onboarding";
import { TranscriptionResultDialog } from "@/components/transcription-result-dialog";
import { GlassWindow } from "@/components/ui/glass-window";
import { Spinner } from "@/components/ui/spinner";
import { CrossFade } from "@/features/cross-fade/cross-fade";
import { useNavigationEvents } from "@/features/navigation/use-navigation-events";
import { AppErrorBoundary } from "@/features/shell/app-error-boundary";
import { AppShell } from "@/features/shell/app-shell";
import { useShortcutFailureToasts } from "@/features/shortcuts/use-shortcut-failure-toasts";
import { useFileTranscriptionListener } from "@/hooks/use-file-transcription-listener";
import { useInvokeOnce } from "@/hooks/use-invoke-once";
import { useMeetingListener } from "@/hooks/use-meeting-listener";
import { dataOr } from "@/lib/async/load-state";
import {
  initialModelState,
  type ModelState,
  subscribeModelState,
} from "@/lib/models/model-state";
import { listenCancellable } from "@/lib/tauri-listener";
import { useModelStoreSync } from "@/stores/model-store";
import { useSettingOrDefault, useSettingsStore } from "@/stores/settings-store";

const READY_SIGNAL_RETRY_MS = 500;

/** Null while checking; a failed check shows onboarding, which can download a model. */
const useShowOnboarding = () => {
  const models = useInvokeOnce("has_any_models_available", z.boolean()).load;
  const [modelReady, setModelReady] = useState(false);
  const showOnboarding =
    models.status === "loading" ? null : !(modelReady || dataOr(models, false));
  return { finishOnboarding: () => setModelReady(true), showOnboarding };
};

const useDebugShortcut = () => {
  const debugMode = useSettingOrDefault("debug_mode");
  const updateSetting = useSettingsStore((s) => s.updateSetting);
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const isDebugShortcut =
        event.shiftKey &&
        event.key.toLowerCase() === "d" &&
        (event.ctrlKey || event.metaKey);

      if (isDebugShortcut) {
        event.preventDefault();
        updateSetting("debug_mode", !debugMode);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [debugMode, updateSetting]);
};

const useReadySignal = (isInitializing: boolean) => {
  const hasSignaledReady = useRef(false);
  useEffect(() => {
    if (isInitializing || hasSignaledReady.current) {
      return;
    }
    let retry: ReturnType<typeof setTimeout>;
    const signalReady = () => {
      invoke("mark_frontend_ready")
        .then(() => {
          hasSignaledReady.current = true;
        })
        .catch((error) => {
          console.error("Failed to notify startup readiness", error);
          retry = setTimeout(signalReady, READY_SIGNAL_RETRY_MS);
        });
    };
    signalReady();
    return () => clearTimeout(retry);
  }, [isInitializing]);
};

/** A transcription or an error ends the drag too. */
const useIsDraggingFile = () => {
  const [isDragging, setIsDragging] = useState(false);
  useEffect(() => {
    const toggleDropZoneOn = (event: string, visible: boolean) =>
      listenCancellable(() => listen(event, () => setIsDragging(visible)));
    const unlistenFns = [
      toggleDropZoneOn("drag-enter", true),
      toggleDropZoneOn("drag-over", true),
      toggleDropZoneOn("drag-leave", false),
      toggleDropZoneOn("file-transcription-progress", false),
      toggleDropZoneOn("file-transcription-error", false),
      toggleDropZoneOn("show-error-dialog", false),
    ];

    return () => {
      for (const unlisten of unlistenFns) {
        unlisten();
      }
    };
  }, []);
  return isDragging;
};

const useModelState = () => {
  const [modelState, setModelState] = useState<ModelState>(initialModelState());
  useEffect(
    () => listenCancellable(() => subscribeModelState(setModelState)),
    []
  );
  return modelState;
};

const useWindowSync = () => {
  const initialize = useSettingsStore((s) => s.initialize);
  useFileTranscriptionListener();
  useMeetingListener();
  useModelStoreSync();
  useNavigationEvents();
  useShortcutFailureToasts();
  useDebugShortcut();
  useEffect(() => {
    initialize();
  }, [initialize]);
};

const DropOverlay = () => (
  <div className="e-fade-in pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-e-bg-deep/60 backdrop-blur-sm">
    <div className="flex flex-col items-center gap-3 text-e-fg-2">
      <DotIcon name="waveform" size={40} />
      <p className="type-row-label">Drop audio or video to transcribe</p>
    </div>
  </div>
);

const StartingEcho = () => (
  <div
    className="flex flex-1 flex-col items-center justify-center gap-3 text-e-fg-3"
    data-tauri-drag-region
  >
    <Spinner size={24} />
    <p className="type-row-desc">Starting Echo…</p>
  </div>
);

type Screen = "app" | "onboarding" | "starting";

function App() {
  const { finishOnboarding, showOnboarding } = useShowOnboarding();
  const isLoading = useSettingsStore((s) => s.isLoading);
  const isDragging = useIsDraggingFile();
  const modelState = useModelState();
  useWindowSync();

  const isCheckingOnboarding = showOnboarding === null;
  const isInitializing = isLoading || isCheckingOnboarding;

  useReadySignal(isInitializing);

  let screen: Screen = "app";
  if (isInitializing) {
    screen = "starting";
  } else if (showOnboarding) {
    screen = "onboarding";
  }
  const screens: Record<Screen, () => ReactNode> = {
    app: () => (
      <>
        <AppShell />
        <TranscriptionResultDialog />
        {isDragging ? <DropOverlay /> : null}
      </>
    ),
    onboarding: () => <Onboarding onModelReady={finishOnboarding} />,
    starting: () => <StartingEcho />,
  };

  return (
    <GlassWindow data-model-state={screen === "app" ? modelState : undefined}>
      {screen === "starting" ? null : <Toaster />}
      <AppErrorBoundary>
        {/* The payoff moments (model ready, Echo started) cross-fade instead of cutting. */}
        <CrossFade
          className="min-h-0 flex-1"
          contentClassName="min-h-0 flex-1"
          swapKey={screen}
        >
          {screens[screen]()}
        </CrossFade>
        {screen === "starting" ? null : <ErrorDialog />}
      </AppErrorBoundary>
    </GlassWindow>
  );
}

export default App;
