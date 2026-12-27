import { isComposingKey } from "@ctrl-ui/react/hooks/use-trigger-menu";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useMotionValue } from "motion/react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { requestAccessibilityPermission } from "tauri-plugin-macos-permissions-api";
import { z } from "zod";
import { useChatEdge } from "@/features/overlay-chat/use-chat-session";
import { useNativeOverlayTransition } from "@/features/overlay-controls/motion/use-native-overlay-transition";
import {
  type ActivityAction,
  activityEdgeFor,
  type OverlayEscapeIntent,
  overlayContentKey,
} from "@/features/overlay-controls/recording-overlay-state";
import { invokeOverlayControl } from "@/features/overlay-controls/runtime/control-invocation";
import {
  CHAT_CONTEXT_EVENT,
  CHAT_CONTEXT_STATE_COMMAND,
  type ChatContextEvent,
  ChatContextEventSchema,
  HELD_TRANSCRIPT_COMMAND,
  NOTIFICATION_HIDE_COMMAND,
  NOTIFICATION_REQUEST_EVENT,
  NOTIFICATION_REQUEST_STATE_COMMAND,
  NOTIFICATION_WINDOW,
  type NotificationRequestEvent,
  NotificationRequestEventSchema,
  OVERLAY_WARNING_COMMAND,
} from "@/features/overlay-controls/runtime/overlay-windows";
import { useFollowLatestText } from "@/features/overlay-controls/use-follow-latest-text";
import { useOverlayEvents } from "@/features/overlay-controls/use-overlay-events";
import {
  closedChatSurface,
  heardChatContext,
  initialChatSurface,
} from "@/features/overlay-notification/chat-surface-state";
import { useMeetingNotice } from "@/features/overlay-notification/meeting-notice";
import { useNoticeKeys } from "@/features/overlay-notification/message/island-notice";
import { createNotificationPresentation } from "@/features/overlay-notification/notification-presentation";
import { updateNoticeFor } from "@/features/overlay-notification/update-notice";
import { useOverlayKey } from "@/features/overlay-notification/use-overlay-key";
import { usePolishModel } from "@/features/polish/use-polish-model";
import { useUpdateStatus } from "@/features/updates/use-update-status";
import {
  initialModelState,
  type ModelState,
  subscribeModelState,
} from "@/lib/models/model-state";
import { listenCancellable } from "@/lib/tauri-listener";

/// Rust holds the text until the surface is dismissed, so the panel can always re-read what it is showing.
const useHeldTranscript = (isShown: boolean) => {
  const [text, setText] = useState("");
  useEffect(() => {
    if (!isShown) {
      return;
    }
    let isStopped = false;
    invoke<unknown>(HELD_TRANSCRIPT_COMMAND.read)
      .then((payload) => {
        const held = z.string().safeParse(payload);
        if (!isStopped && held.success) {
          setText(held.data);
        }
      })
      .catch(() => undefined);
    return () => {
      isStopped = true;
    };
  }, [isShown]);
  return text;
};

const useModelState = (): ModelState => {
  const [state, setState] = useState<ModelState>(initialModelState);
  useEffect(() => listenCancellable(() => subscribeModelState(setState)), []);
  return state;
};

const nextNotificationRequest = (
  current: NotificationRequestEvent | null,
  next: NotificationRequestEvent
) =>
  current === null || next.generation >= current.generation ? next : current;

const parsedNotificationRequest = (
  payload: unknown
): NotificationRequestEvent | null => {
  const parsed = NotificationRequestEventSchema.safeParse(payload);
  return parsed.success ? parsed.data : null;
};
const parsedChatContext = (payload: unknown): ChatContextEvent | null => {
  const parsed = ChatContextEventSchema.safeParse(payload);
  return parsed.success ? parsed.data : null;
};

/// The newest request heard tells Rust whether a hide was sent before a later request reached this window.
const useRequestEvent = () => {
  const [requestEvent, setRequestEvent] =
    useState<NotificationRequestEvent | null>(null);
  const lastSeenGeneration = useRef(0);
  useEffect(() => {
    let isStopped = false;
    const hear = (payload: unknown) => {
      const request = parsedNotificationRequest(payload);
      if (isStopped || request === null) {
        return;
      }
      lastSeenGeneration.current = Math.max(
        lastSeenGeneration.current,
        request.generation
      );
      setRequestEvent((current) => nextNotificationRequest(current, request));
    };
    const stopListening = listenCancellable(() =>
      listen<unknown>(NOTIFICATION_REQUEST_EVENT, (event) =>
        hear(event.payload)
      )
    );
    invoke<unknown>(NOTIFICATION_REQUEST_STATE_COMMAND)
      .then(hear)
      .catch(() => undefined);
    return () => {
      isStopped = true;
      stopListening();
    };
  }, []);
  return { lastSeenGeneration, requestEvent, setRequestEvent };
};

const useNotificationRequest = () => {
  const { lastSeenGeneration, requestEvent, setRequestEvent } =
    useRequestEvent();
  const [chat, setChat] = useState(initialChatSurface);
  useEffect(
    () =>
      listenCancellable(() =>
        listen<unknown>(CHAT_CONTEXT_EVENT, (event) => {
          const context = parsedChatContext(event.payload);
          if (context !== null) {
            setChat((current) => heardChatContext(current, context));
          }
        })
      ),
    []
  );
  useEffect(() => {
    let isStopped = false;
    invoke<unknown>(CHAT_CONTEXT_STATE_COMMAND)
      .then((payload) => {
        const context = parsedChatContext(payload);
        if (!(isStopped || context === null)) {
          setChat((current) => heardChatContext(current, context));
        }
      })
      .catch(() => undefined);
    return () => {
      isStopped = true;
    };
  }, []);
  return {
    chatContext: chat.context,
    clearRequest: () => {
      setChat(closedChatSurface);
      setRequestEvent(null);
    },
    closedChatGeneration: chat.closedGeneration,
    lastSeenGeneration,
    request: requestEvent?.surface ?? null,
  };
};

const useClearRequestOnActiveOperation = (
  hasActiveOperation: boolean,
  clearRequest: () => void
) => {
  useEffect(() => {
    if (hasActiveOperation) {
      clearRequest();
    }
  }, [clearRequest, hasActiveOperation]);
};

const UPDATE_NOTICE_LINGER_MS = 15_000;

/// A notification, not a banner — the offer steps aside so the HUD handle comes back.
const useUpdateNotice = () => {
  const update = useUpdateStatus();
  const [dismissedVersion, setDismissedVersion] = useState<string | null>(null);
  const version = update.snapshot.version;
  const notice = updateNoticeFor({
    dismissedVersion,
    snapshot: update.snapshot,
  });
  // a download in flight keeps the surface; only a dismissible notice steps aside
  const isLingering = version !== null && (notice?.isDismissible ?? false);

  useEffect(() => {
    if (!isLingering) {
      return;
    }
    const timer = setTimeout(
      () => setDismissedVersion(version),
      UPDATE_NOTICE_LINGER_MS
    );
    return () => clearTimeout(timer);
  }, [isLingering, version]);

  return {
    dismiss: () => setDismissedVersion(version),
    install: update.install,
    notice,
  };
};

/// On the window, so whatever is open inside the island takes its own Escape first.
const useDismissKey = (
  intent: OverlayEscapeIntent,
  dismissSurface: () => void
) => {
  const dismissOnEscape = useEffectEvent((event: KeyboardEvent) => {
    // Escape also cancels letters still being composed, in Japanese or Chinese
    const isDismissal =
      event.key === "Escape" &&
      !event.defaultPrevented &&
      !isComposingKey(event);
    if (isDismissal && intent === "dismiss_surface") {
      event.preventDefault();
      dismissSurface();
    }
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => dismissOnEscape(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);
};

const finishRecording = async () => {
  const message = await invokeOverlayControl({
    action: "stop_recording",
    invokeCommand: (command) => invoke(command),
  });
  if (message !== null) {
    await invoke(OVERLAY_WARNING_COMMAND, { message });
  }
};

// Escape cancels a running operation; the finish key ends a recording that can still finish.
const usePresentationKeys = (
  presentation: ReturnType<typeof createNotificationPresentation>
) => {
  useOverlayKey("cancel", presentation.escapeIntent === "cancel_operation");
  useOverlayKey(
    "finish",
    presentation.activityAction?.intent === "finish_recording" &&
      !presentation.activityAction.isPending
  );
};

export const useNotificationController = () => {
  const voice = useMotionValue(0);
  const textScrollRef = useRef<HTMLOutputElement>(null);
  const events = useOverlayEvents(voice);
  const polish = usePolishModel();
  const modelState = useModelState();
  const {
    chatContext,
    clearRequest,
    closedChatGeneration,
    lastSeenGeneration,
    request,
  } = useNotificationRequest();
  const update = useUpdateNotice();
  const meeting = useMeetingNotice();
  const heldTranscript = useHeldTranscript(request === "transcript");
  const presentation = createNotificationPresentation({
    events,
    keys: useNoticeKeys(),
    meetingNotice: meeting.notice,
    modelState,
    request,
    updateNotice: update.notice,
  });
  const transition = useNativeOverlayTransition({
    channel: NOTIFICATION_WINDOW,
    initialMode: "recording",
    mode: presentation.mode,
  });
  const renderMode = presentation.mode === null ? null : transition.staged.mode;
  const chatGeneration =
    chatContext?.generation ??
    (renderMode === "chat" ? closedChatGeneration : null);
  const chatEdge = useChatEdge(chatGeneration, polish.status.state);
  const activityEdge =
    renderMode === "recording"
      ? activityEdgeFor(presentation.activityDecoration)
      : null;

  useClearRequestOnActiveOperation(
    presentation.hasActiveOperation,
    clearRequest
  );
  usePresentationKeys(presentation);
  useFollowLatestText(events.streamingText, textScrollRef);

  /// Takes back only what the HUD asked for — passive activity behind it resurfaces.
  const dismissSurface = () => {
    transition.dismissError();
    if (request !== null) {
      clearRequest();
      return;
    }
    events.dismissPassiveActivity();
  };
  useDismissKey(presentation.escapeIntent, dismissSurface);

  return {
    chatContext,
    chatGeneration,
    contentKey: overlayContentKey({
      hasWords: presentation.activityContent.layout === "live",
      mode: renderMode ?? "recording",
      overlayState: events.state,
      polishState: polish.status.state,
    }),
    dismissActivity: () => {
      const intent = presentation.activityDismissal?.intent;
      if (intent === "cancel_operation") {
        invoke("cancel_operation").catch(() => undefined);
        return;
      }
      if (intent === "dismiss_meeting") {
        meeting.dismiss();
        return;
      }
      if (intent === "dismiss_update") {
        update.dismiss();
        return;
      }
      dismissSurface();
    },
    copyHeldTranscript: async () => {
      await invoke(HELD_TRANSCRIPT_COMMAND.copy);
    },
    dismissSurface,
    edge: renderMode === "chat" ? chatEdge : activityEdge,
    events,
    finishMorph: () => transition.settle(transition.staged.generation),
    heldTranscript,
    voice,
    /// The prompt returns at once; the context watch notices the grant and reads the selection then.
    requestAccessibilityAccess: async () => {
      await requestAccessibilityPermission();
    },
    polish,
    presentation,
    releaseWindow: () => {
      invoke(NOTIFICATION_HIDE_COMMAND, {
        lastSeenRequest: lastSeenGeneration.current,
      }).catch(() => undefined);
    },
    sendHeldTranscriptToChat: () => invoke(HELD_TRANSCRIPT_COMMAND.send),
    renderMode,
    /// Whatever speaks through the island acts through its one button.
    runActivityAction: (intent: ActivityAction["intent"]) => {
      if (intent === "install_update") {
        update.install();
        return;
      }
      if (intent === "stop_meeting") {
        meeting.stop();
        return;
      }
      if (intent === "download_transcription_model") {
        invoke("download_configured_transcription_model").catch(
          () => undefined
        );
        return;
      }
      finishRecording().catch(() => undefined);
    },
    textScrollRef,
    transitionError: transition.error,
    transitionPhase: transition.phase,
  };
};

export type NotificationController = ReturnType<
  typeof useNotificationController
>;
