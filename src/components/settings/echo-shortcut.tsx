import { Button } from "@ctrl-ui/react/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@ctrl-ui/react/ui/tooltip";
import { DotIcon } from "@echo/ui/dot-icon";
import { KeyCombo } from "@echo/ui/key-cap";
import { useId } from "react";
import { IconAction } from "@/features/controls/icon-action";
import { SettingRow } from "@/features/settings/setting-row";
import { useTypesOnWayland } from "@/features/shortcuts/recording/shortcut-wayland";
import { useShortcutEditor } from "@/features/shortcuts/recording/use-shortcut-editor";
import { shortcutKeyLabels } from "@/features/shortcuts/shortcut-keys";
import { getNormalizedOsPlatform } from "@/lib/os";
import type { ShortcutBinding } from "@/lib/types";
import {
  useIsBindingUpdating,
  useSetting,
  useSettingsStore,
} from "@/stores/settings-store";

type ShortcutEditor = ReturnType<typeof useShortcutEditor>;

const WaylandWarning = () => (
  <Tooltip>
    <TooltipTrigger render={<span className="inline-flex" />}>
      <DotIcon
        className="text-e-rec-text"
        label="May type a character"
        name="warning"
        size={14}
      />
    </TooltipTrigger>
    <TooltipContent className="max-w-xs" side="bottom">
      On Wayland this shortcut may also type its character. Pick one without a
      letter or digit.
    </TooltipContent>
  </Tooltip>
);

interface ShortcutButtonProps {
  binding: ShortcutBinding;
  disabled: boolean;
  editor: ShortcutEditor;
  /** What the button changes, for screen readers: "Polish shortcut". */
  subject: string;
}

const noKeysLabel = (isRecording: boolean) =>
  isRecording ? "Press the new keys" : "No shortcut set";

/** The keys are the button: press it, then press the new keys. */
const ShortcutButton = ({
  binding,
  disabled,
  editor,
  subject,
}: ShortcutButtonProps) => {
  const keysId = useId();
  const { isRecording } = editor;
  const keys = shortcutKeyLabels(
    isRecording ? editor.recordedKeys.join("+") : binding.current_binding,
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
          noKeysLabel(isRecording)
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

interface EchoShortcutProps {
  bindingId: string;
  description?: string;
  /** What the buttons change, for screen readers: "Polish shortcut". */
  subject: string;
  title: string;
}

export function EchoShortcut({
  bindingId,
  description,
  subject,
  title,
}: EchoShortcutProps) {
  const binding = useSetting("bindings")?.[bindingId];
  const isLoading = useSettingsStore((state) => state.isLoading);
  const isUpdating = useIsBindingUpdating(bindingId);
  const editor = useShortcutEditor(bindingId);
  const typesOnWaylandKeys = useTypesOnWayland(bindingId);
  if (!binding) {
    return (
      <SettingRow description={description} title={title}>
        <span className="type-row-desc text-e-fg-3">
          {isLoading ? "Loading…" : "No shortcut set"}
        </span>
      </SettingRow>
    );
  }
  const isCustom = binding.current_binding !== binding.default_binding;
  return (
    <SettingRow description={description} title={title}>
      <div className="flex items-center gap-2" ref={editor.containerRef}>
        {typesOnWaylandKeys ? <WaylandWarning /> : null}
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
          binding={binding}
          disabled={isUpdating}
          editor={editor}
          subject={subject}
        />
      </div>
    </SettingRow>
  );
}
