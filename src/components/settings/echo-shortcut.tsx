import { Button } from "@ctrl-ui/react/ui/button";
import { DotIcon } from "@echo/ui/dot-icon";
import { KeyCombo } from "@echo/ui/key-cap";
import { useId } from "react";
import { IconAction } from "@/features/controls/icon-action";
import { SettingRow } from "@/features/settings/setting-row";
import { useShortcutEditor } from "@/features/shortcuts/recording/use-shortcut-editor";
import { shortcutKeyLabels } from "@/features/shortcuts/shortcut-keys";
import { useShortcutStatus } from "@/features/shortcuts/status/use-shortcut-status";
import {
  failureOf,
  type ShortcutStatus,
  workingKeys,
} from "@/features/shortcuts/status/working-keys";
import {
  MISSING_ABILITY,
  useSystemAbilities,
} from "@/hooks/use-system-abilities";
import { getNormalizedOsPlatform } from "@/lib/os";
import type { ShortcutBinding } from "@/lib/types";
import {
  useIsBindingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

type ShortcutEditor = ReturnType<typeof useShortcutEditor>;

interface ShortcutButtonProps {
  disabled: boolean;
  editor: ShortcutEditor;
  /** "" when the desktop bound some without naming them, undefined when there are none. */
  shownKeys: string | undefined;
  /** What the button changes, for screen readers: "Polish shortcut". */
  subject: string;
}

const noKeysLabel = (isRecording: boolean, shownKeys?: string) => {
  if (isRecording) {
    return "Press the new keys";
  }
  return shownKeys === undefined ? "No shortcut set" : "Set by your desktop";
};

/** The keys are the button: press it, then press the new keys. */
const ShortcutButton = ({
  disabled,
  editor,
  shownKeys,
  subject,
}: ShortcutButtonProps) => {
  const keysId = useId();
  const { isRecording } = editor;
  const keys = shortcutKeyLabels(
    isRecording ? editor.recordedKeys.join("+") : shownKeys,
    getNormalizedOsPlatform()
  );
  // One button for both states: the recorder treats clicks on detached nodes as outside.
  return (
    <Button
      aria-describedby={keysId}
      aria-label={
        isRecording ? `Cancel ${subject} change` : `Change ${subject}`
      }
      className="[--cui-button-gap:10px]"
      disabled={disabled}
      onClick={isRecording ? editor.cancel : editor.start}
      size="md"
      variant="surface"
    >
      <span id={keysId}>
        {keys.length === 0 ? (
          noKeysLabel(isRecording, shownKeys)
        ) : (
          <KeyCombo keys={keys} state={isRecording ? "lit" : "ghost"} />
        )}
      </span>
      <DotIcon
        className="text-e-fg-2"
        name={isRecording ? "close" : "pencil"}
        size={14}
      />
    </Button>
  );
};

const WORKS_ON_SELECTED_TEXT = ["chat", "polish"];

/** What the person has to know before pressing the keys: why they do nothing, or what to do first. */
const useShortcutHint = (
  binding: ShortcutBinding,
  { failures }: ShortcutStatus
) => {
  const { canReadSelections } = useSystemAbilities();
  const worksHere =
    canReadSelections || !WORKS_ON_SELECTED_TEXT.includes(binding.id);
  return (
    failureOf(binding, failures)?.reason ??
    (worksHere ? undefined : MISSING_ABILITY.canReadSelections)
  );
};

/** Refused keys stay on the row, beside the reason; a desktop that binds its own has the last word. */
const keysOnTheRow = (binding: ShortcutBinding, status: ShortcutStatus) =>
  status.desktop ? workingKeys(binding, status) : binding.current_binding;

interface EchoShortcutProps {
  bindingId: string;
  description?: string;
  /** What the buttons change, for screen readers: "Polish shortcut". */
  subject: string;
  title: string;
}

const BoundShortcutRow = ({
  binding,
  description,
  subject,
  title,
}: Omit<EchoShortcutProps, "bindingId"> & { binding: ShortcutBinding }) => {
  const isUpdating = useIsBindingUpdating(binding.id);
  const editor = useShortcutEditor(binding.id);
  const status = useShortcutStatus();
  const hint = useShortcutHint(binding, status);
  const isCustom = binding.current_binding !== binding.default_binding;
  return (
    <SettingRow description={hint ?? description} title={title}>
      <div className="flex items-center gap-2" ref={editor.containerRef}>
        {isCustom && !editor.isRecording ? (
          <IconAction
            disabled={isUpdating}
            glyph="redo"
            label={`Reset ${subject}`}
            onClick={editor.reset}
            tooltip="Back to the default keys"
          />
        ) : null}
        <ShortcutButton
          disabled={isUpdating}
          editor={editor}
          shownKeys={keysOnTheRow(binding, status)}
          subject={subject}
        />
      </div>
    </SettingRow>
  );
};

export function EchoShortcut({ bindingId, ...row }: EchoShortcutProps) {
  const binding = useSetting("bindings")?.[bindingId];
  const isLoading = useSettingsStore((state) => state.isLoading);
  return binding ? (
    <BoundShortcutRow binding={binding} {...row} />
  ) : (
    <SettingRow description={row.description} title={row.title}>
      <span className="type-row-desc text-e-fg-3">
        {isLoading ? "Loading…" : "No shortcut set"}
      </span>
    </SettingRow>
  );
}
