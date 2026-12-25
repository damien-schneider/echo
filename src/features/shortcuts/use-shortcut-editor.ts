import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { createShortcutEditSession } from "@/components/settings/shortcut-edit-session";
import { createShortcutKeyRecorder } from "@/components/settings/shortcut-key-recorder";
import { getNormalizedOsPlatform } from "@/lib/os";
import { getKeyName, type OSType } from "@/lib/utils/keyboard";
import { useSettingsActions } from "@/stores/settings-store";

const keyboardOs = (): OSType => {
  const platform = getNormalizedOsPlatform();
  return platform === "mac" ? "macos" : platform;
};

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
  const os = keyboardOs();
  const finish = (combo: string | null) => {
    if (combo) {
      onCombo(combo);
    }
  };
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.repeat) {
      return;
    }
    if (event.key === "Escape") {
      onCancel();
      return;
    }
    event.preventDefault();
    const key = getKeyName(event, os);
    if (key) {
      recorder.press(key);
    }
  };
  const handleKeyUp = (event: KeyboardEvent) => {
    event.preventDefault();
    const key = getKeyName(event, os);
    if (key) {
      finish(recorder.release(key, event));
    }
  };
  const handleClick = (event: MouseEvent) => {
    // The path is fixed at dispatch; the clicked keycap may already be replaced.
    if (container && !event.composedPath().includes(container)) {
      onCancel();
    }
  };
  const fnKey =
    os === "macos"
      ? listen<boolean>("fn-key", (event) => {
          if (event.payload) {
            recorder.press("fn");
          } else {
            finish(recorder.release("fn"));
          }
        })
      : null;
  window.addEventListener("keydown", handleKeyDown);
  window.addEventListener("keyup", handleKeyUp);
  window.addEventListener("click", handleClick);
  return () => {
    fnKey?.then((unlisten) => unlisten());
    window.removeEventListener("keydown", handleKeyDown);
    window.removeEventListener("keyup", handleKeyUp);
    window.removeEventListener("click", handleClick);
  };
};

/** Records a new key combo for one shortcut; global shortcuts pause meanwhile. */
export const useShortcutEditor = (bindingId: string) => {
  const { updateBinding, resetBinding } = useSettingsActions();
  const [recordedKeys, setRecordedKeys] = useState<string[]>([]);
  const [recorder] = useState(() => createShortcutKeyRecorder(setRecordedKeys));
  const [session] = useState(() =>
    createShortcutEditSession({
      resume: () => invoke("resume_shortcuts").catch(logFailure),
      suspend: () => invoke("suspend_shortcuts").catch(logFailure),
    })
  );
  const [isRecording, setIsRecording] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const stop = useEffectEvent((change?: () => Promise<void>) => {
    setIsRecording(false);
    session.end(bindingId, change);
  });
  useEffect(() => {
    const abandon = () => {
      setIsRecording(false);
      session.abandon();
    };
    window.addEventListener("blur", abandon);
    return () => {
      window.removeEventListener("blur", abandon);
      session.abandon();
    };
  }, [session]);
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
  const cancel = () => {
    setIsRecording(false);
    session.abandon();
  };
  const reset = async () => {
    setIsRecording(false);
    await session.abandon();
    await resetBinding(bindingId);
  };
  return { cancel, containerRef, isRecording, recordedKeys, reset, start };
};
