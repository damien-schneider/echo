import type { createShortcutKeyRecorder } from "@/features/shortcuts/recording/shortcut-key-recorder";
import type { OsPlatform } from "@/lib/os";
import { getKeyName } from "@/lib/utils/keyboard";

type RecordedKeyEvent = Pick<
  KeyboardEvent,
  | "altKey"
  | "code"
  | "ctrlKey"
  | "key"
  | "metaKey"
  | "preventDefault"
  | "repeat"
  | "shiftKey"
>;

interface RecordingKeys {
  onCancel: () => void;
  onCombo: (combo: string) => void;
  os: OsPlatform;
  recorder: ReturnType<typeof createShortcutKeyRecorder>;
}

export const recordingKeyHandlers = ({
  onCancel,
  onCombo,
  os,
  recorder,
}: RecordingKeys) => {
  const finish = (combo: string | null) => {
    if (combo) {
      onCombo(combo);
    }
  };
  return {
    // fn never reaches the webview: the backend reports it
    fnKey: (pressed: boolean) => {
      if (pressed) {
        recorder.press("fn");
      } else {
        finish(recorder.release("fn"));
      }
    },
    keydown: (event: RecordedKeyEvent) => {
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
    },
    keyup: (event: RecordedKeyEvent) => {
      event.preventDefault();
      const key = getKeyName(event, os);
      if (key) {
        finish(recorder.release(key, event));
      }
    },
  };
};
