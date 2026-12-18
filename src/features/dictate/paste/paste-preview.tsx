import { DotIcon } from "@/components/ui/dot-icon";
import { useLastDictation } from "@/features/dictate/last-dictation/use-last-dictation";
import {
  pasteKeysName,
  shiftInsertName,
} from "@/features/dictate/paste/paste-methods";
import { dictationText } from "@/features/history/feed/history-feed";
import { MonoLabel } from "@/features/settings/mono-label";
import { getNormalizedOsPlatform } from "@/lib/os";
import type { ClipboardHandling, PasteMethod } from "@/lib/types";
import { useSettingOrDefault } from "@/stores/settings-store";

const SAMPLE_TEXT =
  "could you send the Voxtral build before tomorrow’s standup?";

const arrivalLabel = (method: PasteMethod) => {
  const platform = getNormalizedOsPlatform();
  const keys = pasteKeysName(platform);
  switch (method) {
    case "clipboard_only":
      return `Copied · press ${keys} to paste`;
    case "direct":
      return "Typed where your cursor is";
    case "shift_insert":
      return `Pasted with ${shiftInsertName(platform)}`;
    default:
      return `Pasted with ${keys}`;
  }
};

const clipboardNote = (method: PasteMethod, handling: ClipboardHandling) => {
  if (method === "clipboard_only") {
    return "The dictation waits on your clipboard.";
  }
  return handling === "copy_to_clipboard"
    ? "Your clipboard now holds the dictation."
    : "Your clipboard still holds what you copied before.";
};

/** Your last dictation as it lands at the cursor, and what the clipboard holds after. */
export function PastePreview() {
  const lastDictation = useLastDictation();
  const method = useSettingOrDefault("paste_method");
  const handling = useSettingOrDefault("clipboard_handling");
  const text =
    (lastDictation.status === "ready" &&
      lastDictation.data &&
      dictationText(lastDictation.data)) ||
    SAMPLE_TEXT;
  return (
    <div className="flex flex-col gap-2 px-6">
      <div className="flex items-center gap-2 text-e-fg-2">
        <DotIcon name="window" size={13} />
        <MonoLabel>{arrivalLabel(method)}</MonoLabel>
      </div>
      <p className="type-body-lg text-e-fg-1">
        {text}
        <span
          aria-hidden="true"
          className="ml-0.5 inline-block h-[19px] w-[1.5px] translate-y-[3px] bg-e-lit shadow-[0_0_6px_var(--e-glow-3)]"
        />
      </p>
      <p className="flex items-center gap-2 pt-1.5 text-[12.5px] text-e-fg-3">
        <DotIcon name="copy" size={13} />
        {clipboardNote(method, handling)}
      </p>
    </div>
  );
}
