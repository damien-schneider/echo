import { invoke } from "@tauri-apps/api/core";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { z } from "zod";
import { recordingKeyHandlers } from "@/features/shortcuts/recording/recording-keys";
import { createShortcutEditSession } from "@/features/shortcuts/recording/shortcut-edit-session";
import { createShortcutKeyRecorder } from "@/features/shortcuts/recording/shortcut-key-recorder";
import { getNormalizedOsPlatform } from "@/lib/os";
import { listenCancellable, listenParsed } from "@/lib/tauri-listener";
import { useSettingsActions } from "@/stores/settings-store";

const logFailure = (error: unknown) => console.error(error);

interface RecordingOptions {
  container: HTMLElement | null;
  onCancel: () => void;
  onCombo: (combo: string) => void;
  recorder: ReturnType<typeof createShortcutKeyRecorder>;
}

const listenWhileRecording = ({
  container,
  onCancel,
  onCombo,
  recorder,
}: RecordingOptions) => {
  const os = getNormalizedOsPlatform();
  const keys = recordingKeyHandlers({ onCancel, onCombo, os, recorder });
  const handleClick = (event: MouseEvent) => {
    // The path is fixed at dispatch; the clicked keycap may already be replaced.
    if (container && !event.composedPath().includes(container)) {
      onCancel();
    }
  };
  const stopFnKey =
    os === "mac"
      ? listenCancellable(() => listenParsed("fn-key", z.boolean(), keys.fnKey))
      : null;
  window.addEventListener("keydown", keys.keydown);
  window.addEventListener("keyup", keys.keyup);
  window.addEventListener("click", handleClick);
  return () => {
    stopFnKey?.();
    window.removeEventListener("keydown", keys.keydown);
    window.removeEventListener("keyup", keys.keyup);
    window.removeEventListener("click", handleClick);
  };
};

// Global shortcuts pause while one is recorded, or pressing it would fire it.
const newEditSession = () =>
  createShortcutEditSession({
    resume: () => invoke("resume_shortcuts").catch(logFailure),
    suspend: () => invoke("suspend_shortcuts").catch(logFailure),
  });

type EditSession = ReturnType<typeof newEditSession>;

// Keys pressed in another app never reach the recorder, so leaving drops the recording.
const useAbandonOnBlur = (session: EditSession, cancel: () => void) => {
  const onBlur = useEffectEvent(cancel);
  useEffect(() => {
    const abandon = () => onBlur();
    window.addEventListener("blur", abandon);
    return () => {
      window.removeEventListener("blur", abandon);
      session.abandon();
    };
  }, [session]);
};

export const useShortcutEditor = (bindingId: string) => {
  const { updateBinding, resetBinding } = useSettingsActions();
  const [recordedKeys, setRecordedKeys] = useState<string[]>([]);
  const [recorder] = useState(() => createShortcutKeyRecorder(setRecordedKeys));
  const [session] = useState(newEditSession);
  const [isRecording, setIsRecording] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const cancel = () => {
    setIsRecording(false);
    session.abandon();
  };
  const stop = useEffectEvent((change?: () => Promise<void>) => {
    setIsRecording(false);
    session.end(bindingId, change);
  });
  useAbandonOnBlur(session, cancel);
  useEffect(() => {
    if (!isRecording) {
      return;
    }
    return listenWhileRecording({
      container: containerRef.current,
      onCancel: () => stop(),
      onCombo: (combo) => stop(() => updateBinding(bindingId, combo)),
      recorder,
    });
  }, [isRecording, recorder, bindingId, updateBinding]);
  const start = async () => {
    if (await session.begin(bindingId)) {
      recorder.reset();
      setIsRecording(true);
    }
  };
  const reset = async () => {
    setIsRecording(false);
    await session.abandon();
    await resetBinding(bindingId);
  };
  return { cancel, containerRef, isRecording, recordedKeys, reset, start };
};
